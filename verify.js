const { Pool } = require('pg');
const QueryStream = require('pg-query-stream');
const { pipeline } = require('stream/promises');
const fs = require('fs');

// Use relative path since we will 'cd /app'
const createCsvWriter = require('./source_code/writers/csvWriter');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function runVerify() {
    const client = await pool.connect();
    const output = fs.createWriteStream('verify_output.csv');
    const columns = [{ source: 'id', target: 'ID' }, { source: 'name', target: 'Name' }];
    const writer = createCsvWriter(output, columns);

    try {
        const query = new QueryStream('SELECT id, name FROM records LIMIT 10');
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
        console.log('VERIFY_COMPLETE');
    } catch (err) {
        console.error('VERIFY_FAILED:', err);
    } finally {
        client.release();
        await pool.end();
    }
}

runVerify();
