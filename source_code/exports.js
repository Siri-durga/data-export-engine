const { v4: uuidv4 } = require('uuid');

module.exports = async function (fastify, opts) {
    const { pool } = opts;
    const exports = new Map();

    fastify.post('/exports', async (request, reply) => {
        const { format, columns, compression } = request.body;

        if (!['csv', 'json', 'xml', 'parquet'].includes(format)) {
            return reply.code(400).send({ error: 'Invalid format' });
        }

        if (!columns || !Array.isArray(columns)) {
            return reply.code(400).send({ error: 'Columns selection required' });
        }

        const exportId = uuidv4();
        exports.set(exportId, {
            format,
            columns,
            compression,
            status: 'pending',
            createdAt: new Date(),
        });

        return reply.code(201).send({ exportId, status: 'pending' });
    });

    fastify.get('/exports/:exportId/download', async (request, reply) => {
        const { exportId } = request.params;
        const job = exports.get(exportId);

        if (!job) {
            return reply.code(404).send({ error: 'Export job not found' });
        }

        const { format, columns, compression } = job;
        const extension = format === 'parquet' ? 'parquet' : format;
        reply.header('Content-Disposition', `attachment; filename="export.${extension}${compression === 'gzip' ? '.gz' : ''}"`);

        const contentTypes = {
            csv: 'text/csv',
            json: 'application/json',
            xml: 'application/xml',
            parquet: 'application/vnd.apache.parquet'
        };
        reply.header('Content-Type', contentTypes[format]);

        if (compression === 'gzip' && format !== 'parquet') {
            reply.header('Content-Encoding', 'gzip');
        }

        const client = await pool.connect();
        try {
            const QueryStream = require('pg-query-stream');
            const zlib = require('zlib');
            const { pipeline } = require('stream/promises');

            const selectColumns = columns.map(c => `"${c.source}"`).join(', ');
            const query = new QueryStream(`SELECT ${selectColumns} FROM records`);
            const stream = client.query(query);

            let output = reply.raw;
            if (compression === 'gzip' && format !== 'parquet') {
                const gzip = zlib.createGzip();
                gzip.pipe(reply.raw);
                output = gzip;
            }

            const createCsvWriter = require('./writers/csvWriter');
            const createJsonWriter = require('./writers/jsonWriter');
            const createXmlWriter = require('./writers/xmlWriter');
            const createParquetWriter = require('./writers/parquetWriter');

            let writer;
            if (format === 'csv') writer = createCsvWriter(output, columns);
            else if (format === 'json') writer = createJsonWriter(output, columns);
            else if (format === 'xml') writer = createXmlWriter(output, columns);
            else if (format === 'parquet') writer = createParquetWriter(output, columns);

            try {
                for await (const row of stream) {
                    await writer.write(row);
                }
                await writer.end();
            } catch (streamErr) {
                console.error('STREAMING ERROR:', streamErr);
                throw streamErr;
            }

            reply.sent = true;
            return;
        } catch (err) {
            console.error('EXPORT HANDLER ERROR:', err);
            fastify.log.error(err);
            if (!reply.raw.headersSent) {
                return reply.code(500).send({ error: 'Export failed', message: err.message });
            }
        } finally {
            client.release();
        }
    });


};
