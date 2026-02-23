module.exports = function createJsonWriter(outputStream, columns) {
    let first = true;
    outputStream.write('[');

    return {
        write: (row) => {
            const parts = [];
            if (!first) {
                parts.push(',');
            }
            first = false;

            const obj = {};
            columns.forEach(col => {
                obj[col.target] = row[col.source];
            });

            parts.push(JSON.stringify(obj));

            if (!outputStream.write(parts.join(''))) {
                return new Promise(resolve => outputStream.once('drain', resolve));
            }
            return Promise.resolve();
        },
        end: () => {
            outputStream.write(']');
            outputStream.end();
            return new Promise(resolve => outputStream.on('finish', resolve));
        },
        onError: (err) => {
            outputStream.destroy(err);
        }
    };
};
