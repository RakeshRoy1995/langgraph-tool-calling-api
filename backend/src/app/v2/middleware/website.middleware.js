
const { LanguageConstant } = require('../constant');
const LocationConstant = require('../constant/location.middleware');
const { WebsiteRepository } = require('../repositories');
const LanguageRepository = require('../repositories/language.repository');
const WebsiteContentRepository = require('../repositories/website-content.repository');
const RedisService = require('../services/common/redis.service');

module.exports = async (req, res, next) => {
    try {
        const appcode = req.headers.appcode || "ilyn-bd";
        if (!appcode) throw new Error('COMMON_APP_CODE_REQUIRED');

        let acceptLanguage = req.headers['accept-language'];
        if (acceptLanguage) {
            const langArr = acceptLanguage.split('-');
            if (langArr.length > 0) {
                acceptLanguage = langArr[0];
            }
        }
        let countryCode = req.headers['x-country-code'];
        
        const website = await WebsiteRepository.getOne({ slug: appcode, status: 'active', countryCode: countryCode ? countryCode.toUpperCase() : null});
        if (!website) throw new Error('COMMON_INVALID_COUNTRY_CODE');
        if (website.countries.length === 0) throw new Error('COMMON_INVALID_COUNTRY_CODE');

        if (!countryCode) {
            countryCode = website.countries[0].code;
        }

        if (acceptLanguage) {
            req['accept-language'] = acceptLanguage;
        } else if (website.language_code) {
            req['accept-language'] = website.language_code;
        } else {
            req['accept-language'] = LanguageConstant.DEFAULT_LANGUAGE_CODE;
        }

        req.currencyCode = website.currency_code;
        req.appId = website.id;
        req.appCode = website.slug;
        req.countryCode = countryCode;
        req.vat_config_type = website.vat_config_type;
        req.is_vat_applicable = website.is_vat_applicable;

        // For language
        const key = `lang:${req['accept-language']}`;
        let langKey = (await RedisService.get(key)) || '';

        if (!langKey) {
            // Get configuration from db
            const langWhere = {
                code : req['accept-language'],
                is_active: true
            }

            const data = await LanguageRepository.getByCode(langWhere);
            if (!data) throw new Error('COMMON_INVALID_LANGUAGE_CODE');
            await RedisService.set(key, req['accept-language']);
        }

        const website_content_key = `website-content:${req['accept-language']}`;
        let website_contentKey = (await RedisService.getJson(website_content_key)) || '';
        if (!website_contentKey) {
            const data = await WebsiteContentRepository.getAll(req['accept-language']);
            const res = [...data]
            await RedisService.setJson(website_content_key, res );
        }

        return next();
    } catch (error) {
        return next(error);
    }
}