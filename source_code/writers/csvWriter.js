const { stringify } = require('csv-stringify');

module.exports = function createCsvWriter(outputStream, columns) {
    const transformer = stringify({
        header: true,
        columns: columns.reduce((acc, col) => {
            acc[col.source] = col.target;
            return acc;
        }, {}),
        cast: {
            object: (value) => JSON.stringify(value)
        }
    });

    transformer.pipe(outputStream);

    return {
        write: (row) => {
            if (!transformer.write(row)) {
                return new Promise(resolve => transformer.once('drain', resolve));
            }
            return Promise.resolve();
        },
        end: () => {
            transformer.end();
            return new Promise(resolve => transformer.on('finish', resolve));
        },
        onError: (err) => transformer.destroy(err)
    };
};
