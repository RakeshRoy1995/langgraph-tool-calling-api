'use strict';

const fs = require('fs');
const path = require('path');

const validators = {}

const folders = [
    path.join(__dirname, '')
]
for (let i = 0; i < folders.length; i++) {
    const folderPath = folders[i]

    fs.readdirSync(folderPath)
        .filter(filePath => {
            return (filePath.indexOf('.') !== 0) && (filePath.slice(-3) === '.js')
        })
        .forEach(filePath => {
            const file = require(path.join(folderPath, filePath));
            if (file.name) {
                validators[file.name] = file;
            }
        });
}

for (let i = 0; i < folders.length; i++) {
    const validatorPath = folders[i]
    fs.readdirSync(validatorPath)
        .filter(file => {
            return (file.indexOf('.') !== 0) && (file.slice(-3) === '.js')
        })
        .forEach(file => {
            const validator = require(path.join(validatorPath, file));
            if (validator.name) {
                validators[validator.name] = validator;
            }
        });
}

module.exports = validators;