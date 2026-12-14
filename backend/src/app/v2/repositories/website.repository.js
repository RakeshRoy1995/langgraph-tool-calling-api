const db = require('../../models');

const WebsiteRepository = {
    // Read-only lookup: runs in autocommit, no explicit transaction needed.
    getOne: async ({ slug, status, countryCode }) => {
        let websiteWhere = { slug, status };
        let countryWhere = {};
        if (countryCode) {
            countryWhere = { code: countryCode };
        }
        const data = await db.Website.findOne({
            where: websiteWhere,
            include: [
                {
                    model: db.Country,
                    as: 'countries',
                    where: countryWhere,
                    required: countryCode ? true : false,
                    attributes: ['id', 'name', 'code'],
                    through: { attributes: [], where: { deleted_at: null } },
                }
            ],
        });
        return data;
    },
};

module.exports = WebsiteRepository;
