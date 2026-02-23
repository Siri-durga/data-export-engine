const parquet = require('parquetjs-lite');

module.exports = function createParquetWriter(outputStream, columns) {
    const schemaObj = {};
    columns.forEach(col => {
        if (col.source === 'metadata') {
            schemaObj[col.target] = {
                fields: {
                    category: { type: 'UTF8' },
                    tags: { type: 'UTF8', list: true },
                    details: {
                        fields: {
                            weight: { type: 'DOUBLE' },
                            dimensions: { type: 'UTF8' }
                        }
                    }
                }
            };
        } else if (col.source === 'value') {
            schemaObj[col.target] = { type: 'DOUBLE' };
        } else if (col.source === 'id') {
            schemaObj[col.target] = { type: 'INT64' };
        } else if (col.source === 'created_at') {
            schemaObj[col.target] = { type: 'TIMESTAMP_MICROS' };
        } else {
            schemaObj[col.target] = { type: 'UTF8' };
        }
    });

    const schema = new parquet.ParquetSchema(schemaObj);
    let writer;
    const initPromise = parquet.ParquetWriter.openStream(schema, outputStream).then(w => {
        writer = w;
    });

    return {
        write: async (row) => {
            await initPromise;
            const data = {};
            columns.forEach(col => {
                data[col.target] = row[col.source];
            });
            await writer.appendRow(data);
        },
        end: async () => {
            await initPromise;
            await writer.close();
        },
        onError: (err) => {
            outputStream.destroy(err);
        }
    };
};
