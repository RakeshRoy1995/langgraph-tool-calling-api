const RedisService = require('./redis.service');

const LanguageConvertService = {
    getMultipleContentValue: async (req, messages, value= null) => {
        const lang = req['accept-language'];
        const website_content_key = `website-content:${lang}`;
        if (lang) {
            const data = (await RedisService.getJson(website_content_key)) || ''
            let messagei = []
            for(const message of messages) {
                const content_data = data[0]?.find((d)=> d.content_key == message)
                
                if (content_data?.content_value) {
                    if(value) {
                        messagei.push(content_data?.content_value.replace('{val}', value));
                    } else {
                        messagei.push(content_data?.content_value);
                    }
                } 
            }
            return messagei.join(' ');
        }
        return messages
    },

    getContentValue: async (req, message, value= null) => {
        const lang = req['accept-language'];
        const website_content_key = `website-content:${lang}`;
        if (lang) {
            const data = (await RedisService.getJson(website_content_key)) || ''
            const content_data = data[0]?.find((d)=> d.content_key == message)
            if (content_data?.content_value) {
                if(value) {
                    return content_data?.content_value.replace('{val}', value);
                } 
                return  content_data?.content_value;
            }
        }
        return message;
    },
};

LanguageConvertService.name = 'LanguageConvertService';
module.exports = LanguageConvertService;
