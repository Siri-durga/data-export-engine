const { create } = require('xmlbuilder2');

module.exports = function createXmlWriter(outputStream, columns) {
    outputStream.write('<?xml version="1.0" encoding="UTF-8"?>\n<records>\n');

    function convertToXml(obj, parentName) {
        let xml = `<${parentName}>`;
        for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'object' && value !== null) {
                xml += convertToXml(value, key);
            } else {
                const escapedValue = create({ val: value }).root().toString().replace(/<\?xml.*?\?>/, '');
                xml += `<${key}>${escapedValue}</${key}>`;
            }
        }
        xml += `</${parentName}>`;
        return xml;
    }

    return {
        write: (row) => {
            let xmlRow = '  <record>\n';
            columns.forEach(col => {
                const val = row[col.source];
                if (typeof val === 'object' && val !== null) {
                    xmlRow += `    ${convertToXml(val, col.target)}\n`;
                } else {
                    const escapedValue = create({ val: val }).root().toString().replace(/<\?xml.*?\?>/, '');
                    xmlRow += `    <${col.target}>${escapedValue}</${col.target}>\n`;
                }
            });
            xmlRow += '  </record>\n';
            if (!outputStream.write(xmlRow)) {
                return new Promise(resolve => outputStream.once('drain', resolve));
            }
            return Promise.resolve();
        },
        end: () => {
            outputStream.write('</records>');
            outputStream.end();
            return new Promise(resolve => outputStream.on('finish', resolve));
        },
        onError: (err) => {
            outputStream.destroy(err);
        }
    };
};
