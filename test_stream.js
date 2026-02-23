const { Pool } = require('pg');
const QueryStream = require('pg-query-stream');
const { pipeline } = require('stream/promises');
const fs = require('fs');
const createCsvWriter = require('./source_code/writers/csvWriter');

const pool = new Pool({
    connectionString: 'postgres://user:password@localhost:5432/exports_db',
});

async function runTest() {
    const client = await pool.connect();
    const output = fs.createWriteStream('test_output.csv');
    const columns = [{ source: 'id', target: 'ID' }, { source: 'name', target: 'Name' }];
    const writer = createCsvWriter(output, columns);

    try {
        const query = new QueryStream('SELECT id, name FROM records LIMIT 10000');
        const stream = client.query(query);

        await pipeline(
            stream,
            async function* (source) {
                for await (const row of source) {
                    await writer.write(row);
                }
                await writer.end();
            }
        );
        console.log('Stream test completed successfully');
    } catch (err) {
        console.error('Stream test failed:', err);
    } finally {
        client.release();
        await pool.end();
    }
}

runTest();
