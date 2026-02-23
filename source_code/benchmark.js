const { Writable } = require('stream');

module.exports = async function (fastify, opts) {
    const { pool } = opts;

    fastify.get('/exports/benchmark', async (request, reply) => {
        const formats = ['csv', 'json', 'xml', 'parquet'];
        const columns = [
            { source: 'id', target: 'ID' },
            { source: 'name', target: 'Name' },
            { source: 'value', target: 'Value' },
            { source: 'metadata', target: 'Metadata' }
        ];

        const results = [];

        for (const format of formats) {
            const start = Date.now();
            let bytesWritten = 0;
            let peakMemory = 0;

            const memoryInterval = setInterval(() => {
                const mem = process.memoryUsage().rss / (1024 * 1024);
                if (mem > peakMemory) peakMemory = mem;
            }, 50);

            const client = await pool.connect();
            try {
                const QueryStream = require('pg-query-stream');
                const query = new QueryStream(`SELECT id, name, value, metadata FROM records`);
                const stream = client.query(query);

                const counter = new Writable({
                    write(chunk, encoding, callback) {
                        bytesWritten += chunk.length;
                        callback();
                    }
                });

                const createCsvWriter = require('./writers/csvWriter');
                const createJsonWriter = require('./writers/jsonWriter');
                const createXmlWriter = require('./writers/xmlWriter');
                const createParquetWriter = require('./writers/parquetWriter');

                let writer;
                if (format === 'csv') writer = createCsvWriter(counter, columns);
                else if (format === 'json') writer = createJsonWriter(counter, columns);
                else if (format === 'xml') writer = createXmlWriter(counter, columns);
                else if (format === 'parquet') writer = createParquetWriter(counter, columns);

                for await (const row of stream) {
                    await writer.write(row);
                }
                await writer.end();

                results.push({
                    format,
                    durationSeconds: (Date.now() - start) / 1000,
                    fileSizeBytes: bytesWritten,
                    peakMemoryMB: peakMemory
                });
                console.log(`Benchmark completed for ${format}:`, results[results.length - 1]);
            } catch (err) {
                console.error(`Benchmark failed for ${format}:`, err);
                fastify.log.error(err);
            } finally {
                client.release();
                clearInterval(memoryInterval);
            }
        }

        return {
            datasetRowCount: 10000000,
            results
        };
    });
};
