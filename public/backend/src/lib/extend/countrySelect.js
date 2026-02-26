// 国家列表
const COUNTRIES =[
    {
        "name": "阿富汗 | Afghanistan",
        "code": "AF"
    },
    {
        "name": "奥兰群岛 | Aland Islands",
        "code": "AX"
    },
    {
        "name": "阿尔巴尼亚 | Albania",
        "code": "AL"
    },
    {
        "name": "阿尔及利亚 | Algeria",
        "code": "DZ"
    },
    {
        "name": "美属萨摩亚 | American Samoa",
        "code": "AS"
    },
    {
        "name": "安道尔 | Andorra",
        "code": "AD"
    },
    {
        "name": "安哥拉 | Angola",
        "code": "AO"
    },
    {
        "name": "安圭拉 | Anguilla",
        "code": "AI"
    },
    {
        "name": "安提瓜和巴布达 | Antigua and Barbuda",
        "code": "AG"
    },
    {
        "name": "阿根廷 | Argentina",
        "code": "AR"
    },
    {
        "name": "亚美尼亚 | Armenia",
        "code": "AM"
    },
    {
        "name": "阿鲁巴 | Aruba",
        "code": "AW"
    },
    {
        "name": "澳大利亚 | Australia",
        "code": "AU"
    },
    {
        "name": "奥地利 | Austria",
        "code": "AT"
    },
    {
        "name": "阿塞拜疆 | Azerbaijan",
        "code": "AZ"
    },
    {
        "name": "孟加拉 | Bangladesh",
        "code": "BD"
    },
    {
        "name": "巴林 | Bahrain",
        "code": "BH"
    },
    {
        "name": "巴哈马 | Bahamas",
        "code": "BS"
    },
    {
        "name": "巴巴多斯 | Barbados",
        "code": "BB"
    },
    {
        "name": "白俄罗斯 | Belarus",
        "code": "BY"
    },
    {
        "name": "比利时 | Belgium",
        "code": "BE"
    },
    {
        "name": "伯利兹 | Belize",
        "code": "BZ"
    },
    {
        "name": "贝宁 | Benin",
        "code": "BJ"
    },
    {
        "name": "百慕大 | Bermuda",
        "code": "BM"
    },
    {
        "name": "不丹 | Bhutan",
        "code": "BT"
    },
    {
        "name": "玻利维亚 | Bolivia",
        "code": "BO"
    },
    {
        "name": "波斯尼亚和黑塞哥维那 | Bosnia and Herzegovina",
        "code": "BA"
    },
    {
        "name": "博茨瓦纳 | Botswana",
        "code": "BW"
    },
    {
        "name": "布维岛 | Bouvet Island",
        "code": "BV"
    },
    {
        "name": "巴西 | Brazil",
        "code": "BR"
    },
    {
        "name": "文莱 | Brunei",
        "code": "BN"
    },
    {
        "name": "保加利亚 | Bulgaria",
        "code": "BG"
    },
    {
        "name": "布基纳法索 | Burkina Faso",
        "code": "BF"
    },
    {
        "name": "布隆迪 | Burundi",
        "code": "BI"
    },
    {
        "name": "柬埔寨 | Cambodia",
        "code": "KH"
    },
    {
        "name": "喀麦隆 | Cameroon",
        "code": "CM"
    },
    {
        "name": "加拿大 | Canada",
        "code": "CA"
    },
    {
        "name": "佛得角 | Cape Verde",
        "code": "CV"
    },
    {
        "name": "中非 | Central African Republic",
        "code": "CF"
    },
    {
        "name": "乍得 | Chad",
        "code": "TD"
    },
    {
        "name": "智利 | Chile",
        "code": "CL"
    },
    {
        "name": "圣诞岛 | Christmas Islands",
        "code": "CX"
    },
    {
        "name": "科科斯（基林）群岛 | Cocos (keeling) Islands",
        "code": "CC"
    },
    {
        "name": "哥伦比亚 | Colombia",
        "code": "CO"
    },
    {
        "name": "科摩罗 | Comoros",
        "code": "KM"
    },
    {
        "name": "刚果（金） | Congo (Congo-Kinshasa)",
        "code": "CD"
    },
    {
        "name": "刚果 | Congo",
        "code": "CG"
    },
    {
        "name": "库克群岛 | Cook Islands",
        "code": "CK"
    },
    {
        "name": "哥斯达黎加 | Costa Rica",
        "code": "CR"
    },
    {
        "name": "科特迪瓦 | Cote D'Ivoire",
        "code": "CI"
    },
    {
        "name": "中国 | China",
        "code": "CN"
    },
    {
        "name": "克罗地亚 | Croatia",
        "code": "HR"
    },
    {
        "name": "古巴 | Cuba",
        "code": "CU"
    },
    {
        "name": "捷克 | Czech",
        "code": "CZ"
    },
    {
        "name": "塞浦路斯 | Cyprus",
        "code": "CY"
    },
    {
        "name": "丹麦 | Denmark",
        "code": "DK"
    },
    {
        "name": "吉布提 | Djibouti",
        "code": "DJ"
    },
    {
        "name": "多米尼加 | Dominica",
        "code": "DM"
    },
    {
        "name": "厄瓜多尔 | Ecuador",
        "code": "EC"
    },
    {
        "name": "埃及 | Egypt",
        "code": "EG"
    },
    {
        "name": "赤道几内亚 | Equatorial Guinea",
        "code": "GQ"
    },
    {
        "name": "厄立特里亚 | Eritrea",
        "code": "ER"
    },
    {
        "name": "爱沙尼亚 | Estonia",
        "code": "EE"
    },
    {
        "name": "埃塞俄比亚 | Ethiopia",
        "code": "ET"
    },
    {
        "name": "法罗群岛 | Faroe Islands",
        "code": "FO"
    },
    {
        "name": "斐济 | Fiji",
        "code": "FJ"
    },
    {
        "name": "芬兰 | Finland",
        "code": "FI"
    },
    {
        "name": "法国 | France",
        "code": "FR"
    },
    {
        "name": "法国大都会 | MetropolitanFrance",
        "code": "FX"
    },
    {
        "name": "法属圭亚那 | French Guiana",
        "code": "GF"
    },
    {
        "name": "法属波利尼西亚 | French Polynesia",
        "code": "PF"
    },
    {
        "name": "加蓬 | Gabon",
        "code": "GA"
    },
    {
        "name": "冈比亚 | Gambia",
        "code": "GM"
    },
    {
        "name": "格鲁吉亚 | Georgia",
        "code": "GE"
    },
    {
        "name": "德国 | Germany",
        "code": "DE"
    },
    {
        "name": "加纳 | Ghana",
        "code": "GH"
    },
    {
        "name": "直布罗陀 | Gibraltar",
        "code": "GI"
    },
    {
        "name": "希腊 | Greece",
        "code": "GR"
    },
    {
        "name": "格林纳达 | Grenada",
        "code": "GD"
    },
    {
        "name": "瓜德罗普岛 | Guadeloupe",
        "code": "GP"
    },
    {
        "name": "关岛 | Guam",
        "code": "GU"
    },
    {
        "name": "危地马拉 | Guatemala",
        "code": "GT"
    },
    {
        "name": "根西岛 | Guernsey",
        "code": "GG"
    },
    {
        "name": "几内亚比绍 | Guinea-Bissau",
        "code": "GW"
    },
    {
        "name": "几内亚 | Guinea",
        "code": "GN"
    },
    {
        "name": "圭亚那 | Guyana",
        "code": "GY"
    },
    {
        "name": "海地 | Haiti",
        "code": "HT"
    },
    {
        "name": "洪都拉斯 | Honduras",
        "code": "HN"
    },
    {
        "name": "匈牙利 | Hungary",
        "code": "HU"
    },
    {
        "name": "冰岛 | Iceland",
        "code": "IS"
    },
    {
        "name": "印度 | India",
        "code": "IN"
    },
    {
        "name": "印度尼西亚 | Indonesia",
        "code": "ID"
    },
    {
        "name": "伊朗 | Iran",
        "code": "IR"
    },
    {
        "name": "伊拉克 | Iraq",
        "code": "IQ"
    },
    {
        "name": "爱尔兰 | Ireland",
        "code": "IE"
    },
    {
        "name": "马恩岛 | Isle of Man",
        "code": "IM"
    },
    {
        "name": "以色列 | Israel",
        "code": "IL"
    },
    {
        "name": "意大利 | Italy",
        "code": "IT"
    },
    {
        "name": "牙买加 | Jamaica",
        "code": "JM"
    },
    {
        "name": "日本 | Japan",
        "code": "JP"
    },
    {
        "name": "泽西岛 | Jersey",
        "code": "JE"
    },
    {
        "name": "约旦 | Jordan",
        "code": "JO"
    },
    {
        "name": "哈萨克斯坦 | Kazakhstan",
        "code": "KZ"
    },
    {
        "name": "肯尼亚 | Kenya",
        "code": "KE"
    },
    {
        "name": "基里巴斯 | Kiribati",
        "code": "KI"
    },
    {
        "name": "韩国 | Korea (South)",
        "code": "KR"
    },
    {
        "name": "朝鲜 | Korea (North)",
        "code": "KP"
    },
    {
        "name": "科威特 | Kuwait",
        "code": "KW"
    },
    {
        "name": "吉尔吉斯斯坦 | Kyrgyzstan",
        "code": "KG"
    },
    {
        "name": "老挝 | Laos",
        "code": "LO"
    },
    {
        "name": "拉脱维亚 | Latvia",
        "code": "LV"
    },
    {
        "name": "黎巴嫩 | Lebanon",
        "code": "LB"
    },
    {
        "name": "莱索托 | Lesotho",
        "code": "LS"
    },
    {
        "name": "利比里亚 | Liberia",
        "code": "LR"
    },
    {
        "name": "利比亚 | Libya",
        "code": "LY"
    },
    {
        "name": "列支敦士登 | Liechtenstein",
        "code": "LI"
    },
    {
        "name": "立陶宛 | Lithuania",
        "code": "LT"
    },
    {
        "name": "卢森堡 | Luxembourg",
        "code": "LU"
    },
    {
        "name": "马其顿 | Macedonia",
        "code": "MK"
    },
    {
        "name": "马拉维 | Malawi",
        "code": "MW"
    },
    {
        "name": "马来西亚 | Malaysia",
        "code": "MY"
    },
    {
        "name": "马达加斯加 | Madagascar",
        "code": "MG"
    },
    {
        "name": "马尔代夫 | Maldives",
        "code": "MV"
    },
    {
        "name": "马里 | Mali",
        "code": "ML"
    },
    {
        "name": "马耳他 | Malta",
        "code": "MT"
    },
    {
        "name": "马绍尔群岛 | Marshall Islands",
        "code": "MH"
    },
    {
        "name": "马提尼克岛 | Martinique",
        "code": "MQ"
    },
    {
        "name": "毛里塔尼亚 | Mauritania",
        "code": "MR"
    },
    {
        "name": "毛里求斯 | Mauritius",
        "code": "MU"
    },
    {
        "name": "马约特 | Mayotte",
        "code": "YT"
    },
    {
        "name": "墨西哥 | Mexico",
        "code": "MX"
    },
    {
        "name": "密克罗尼西亚 | Micronesia",
        "code": "MF"
    },
    {
        "name": "摩尔多瓦 | Moldova",
        "code": "MD"
    },
    {
        "name": "摩纳哥 | Monaco",
        "code": "MC"
    },
    {
        "name": "蒙古 | Mongolia",
        "code": "MN"
    },
    {
        "name": "黑山 | Montenegro",
        "code": "ME"
    },
    {
        "name": "蒙特塞拉特 | Montserrat",
        "code": "MS"
    },
    {
        "name": "摩洛哥 | Morocco",
        "code": "MA"
    },
    {
        "name": "莫桑比克 | Mozambique",
        "code": "MZ"
    },
    {
        "name": "缅甸 | Myanmar",
        "code": "MM"
    },
    {
        "name": "纳米比亚 | Namibia",
        "code": "NA"
    },
    {
        "name": "瑙鲁 | Nauru",
        "code": "NR"
    },
    {
        "name": "尼泊尔 | Nepal",
        "code": "NP"
    },
    {
        "name": "荷兰 | Netherlands",
        "code": "NL"
    },
    {
        "name": "新喀里多尼亚 | New Caledonia",
        "code": "NC"
    },
    {
        "name": "新西兰 | New Zealand",
        "code": "NZ"
    },
    {
        "name": "尼加拉瓜 | Nicaragua",
        "code": "NI"
    },
    {
        "name": "尼日尔 | Niger",
        "code": "NE"
    },
    {
        "name": "尼日利亚 | Nigeria",
        "code": "NG"
    },
    {
        "name": "纽埃 | Niue",
        "code": "NU"
    },
    {
        "name": "诺福克岛 | Norfolk Island",
        "code": "NF"
    },
    {
        "name": "挪威 | Norway",
        "code": "NO"
    },
    {
        "name": "阿曼 | Oman",
        "code": "OM"
    },
    {
        "name": "巴基斯坦 | Pakistan",
        "code": "PK"
    },
    {
        "name": "帕劳 | Palau",
        "code": "PW"
    },
    {
        "name": "巴勒斯坦 | Palestine",
        "code": "PS"
    },
    {
        "name": "巴拿马 | Panama",
        "code": "PA"
    },
    {
        "name": "巴布亚新几内亚 | Papua New Guinea",
        "code": "PG"
    },
    {
        "name": "秘鲁 | Peru",
        "code": "PE"
    },
    {
        "name": "菲律宾 | Philippines",
        "code": "PH"
    },
    {
        "name": "皮特凯恩群岛 | Pitcairn Islands",
        "code": "PN"
    },
    {
        "name": "波兰 | Poland",
        "code": "PL"
    },
    {
        "name": "葡萄牙 | Portugal",
        "code": "PT"
    },
    {
        "name": "波多黎各 | Puerto Rico",
        "code": "PR"
    },
    {
        "name": "卡塔尔 | Qatar",
        "code": "QA"
    },
    {
        "name": "留尼汪岛 | Reunion",
        "code": "RE"
    },
    {
        "name": "罗马尼亚 | Romania",
        "code": "RO"
    },
    {
        "name": "卢旺达 | Rwanda",
        "code": "RW"
    },
    {
        "name": "俄罗斯联邦 | Russian Federation",
        "code": "RU"
    },
    {
        "name": "圣赫勒拿 | Saint Helena",
        "code": "SH"
    },
    {
        "name": "圣基茨和尼维斯 | Saint Kitts-Nevis",
        "code": "KN"
    },
    {
        "name": "圣卢西亚 | Saint Lucia",
        "code": "LC"
    },
    {
        "name": "圣文森特和格林纳丁斯 | Saint Vincent and the Grenadines",
        "code": "VG"
    },
    {
        "name": "萨尔瓦多 | El Salvador",
        "code": "SV"
    },
    {
        "name": "萨摩亚 | Samoa",
        "code": "WS"
    },
    {
        "name": "圣马力诺 | San Marino",
        "code": "SM"
    },
    {
        "name": "圣多美和普林西比 | Sao Tome and Principe",
        "code": "ST"
    },
    {
        "name": "沙特阿拉伯 | Saudi Arabia",
        "code": "SA"
    },
    {
        "name": "塞内加尔 | Senegal",
        "code": "SN"
    },
    {
        "name": "塞舌尔 | Seychelles",
        "code": "SC"
    },
    {
        "name": "塞拉利昂 | Sierra Leone",
        "code": "SL"
    },
    {
        "name": "新加坡 | Singapore",
        "code": "SG"
    },
    {
        "name": "塞尔维亚 | Serbia",
        "code": "RS"
    },
    {
        "name": "斯洛伐克 | Slovakia",
        "code": "SK"
    },
    {
        "name": "斯洛文尼亚 | Slovenia",
        "code": "SI"
    },
    {
        "name": "所罗门群岛 | Solomon Islands",
        "code": "SB"
    },
    {
        "name": "索马里 | Somalia",
        "code": "SO"
    },
    {
        "name": "南非 | South Africa",
        "code": "ZA"
    },
    {
        "name": "西班牙 | Spain",
        "code": "ES"
    },
    {
        "name": "斯里兰卡 | Sri Lanka",
        "code": "LK"
    },
    {
        "name": "苏丹 | Sudan",
        "code": "SD"
    },
    {
        "name": "苏里南 | Suriname",
        "code": "SR"
    },
    {
        "name": "斯威士兰 | Swaziland",
        "code": "SZ"
    },
    {
        "name": "瑞典 | Sweden",
        "code": "SE"
    },
    {
        "name": "瑞士 | Switzerland",
        "code": "CH"
    },
    {
        "name": "叙利亚 | Syria",
        "code": "SY"
    },
    {
        "name": "塔吉克斯坦 | Tajikistan",
        "code": "TJ"
    },
    {
        "name": "坦桑尼亚 | Tanzania",
        "code": "TZ"
    },
    {
        "name": "泰国 | Thailand",
        "code": "TH"
    },
    {
        "name": "特立尼达和多巴哥 | Trinidad and Tobago",
        "code": "TT"
    },
    {
        "name": "东帝汶 | Timor-Leste",
        "code": "TL"
    },
    {
        "name": "多哥 | Togo",
        "code": "TG"
    },
    {
        "name": "托克劳 | Tokelau",
        "code": "TK"
    },
    {
        "name": "汤加 | Tonga",
        "code": "TO"
    },
    {
        "name": "突尼斯 | Tunisia",
        "code": "TN"
    },
    {
        "name": "土耳其 | Turkey",
        "code": "TR"
    },
    {
        "name": "土库曼斯坦 | Turkmenistan",
        "code": "TM"
    },
    {
        "name": "图瓦卢 | Tuvalu",
        "code": "TV"
    },
    {
        "name": "乌干达 | Uganda",
        "code": "UG"
    },
    {
        "name": "乌克兰 | Ukraine",
        "code": "UA"
    },
    {
        "name": "阿拉伯联合酋长国 | United Arab Emirates",
        "code": "AE"
    },
    {
        "name": "英国 | United Kingdom",
        "code": "UK"
    },
    {
        "name": "美国 | United States",
        "code": "US"
    },
    {
        "name": "乌拉圭 | Uruguay",
        "code": "UY"
    },
    {
        "name": "乌兹别克斯坦 | Uzbekistan",
        "code": "UZ"
    },
    {
        "name": "瓦努阿图 | Vanuatu",
        "code": "VU"
    },
    {
        "name": "梵蒂冈 | Vatican City",
        "code": "VA"
    },
    {
        "name": "委内瑞拉 | Venezuela",
        "code": "VE"
    },
    {
        "name": "越南 | Vietnam",
        "code": "VN"
    },
    {
        "name": "瓦利斯群岛和富图纳群岛 | Wallis and Futuna",
        "code": "WF"
    },
    {
        "name": "西撒哈拉 | Western Sahara",
        "code": "EH"
    },
    {
        "name": "也门 | Yemen",
        "code": "YE"
    },
    {
        "name": "南斯拉夫 | Yugoslavia",
        "code": "YU"
    },
    {
        "name": "赞比亚 | Zambia",
        "code": "ZM"
    }
]

// 样式
const STYLES = `
.layui-country-selector{width:100%;position:relative}.layui-country-selector *{box-sizing:border-box}.layui-country-selector-title{width:100%;height:38px;line-height:38px;border:1px solid #eee;border-radius:2px;cursor:pointer;padding:0 30px 0 10px;position:relative;overflow:hidden;background-color:#fff}.layui-country-selector-field-input{border:0;width:0;height:0;display:block}.layui-country-selector.active .layui-country-selector-title,.layui-country-selector-title:hover{border-color:#d2d2d2}.layui-country-selector-title .layui-edge{position:absolute;right:10px;top:50%;margin-top:-3px;cursor:pointer;border-width:6px;border-top-color:#c2c2c2;border-top-style:solid;transition:all .3s;-webkit-transition:all .3s}.layui-country-selector.active .layui-country-selector-title .layui-edge{margin-top:-9px;-webkit-transform:rotate(180deg);transform:rotate(180deg)}.layui-country-selector-body{position:absolute;left:0;right:0;top:50px;border-radius:2px;border:1px solid transparent;box-shadow:1px 2px 3px 0 transparent;background-color:#fff;height:0;overflow:hidden;opacity:0}.layui-country-selector.active .layui-country-selector-body{z-index:20;top:42px;height:auto;border:1px solid #eee;box-shadow:1px 2px 6px 0 #aaa;opacity:1}.layui-country-selector-search{padding:10px;border-bottom:1px solid #eee}.layui-country-selector-search-input{width:100%;height:32px;border:1px solid #eee;padding:0 8px;border-radius:4px}.layui-country-selector-search-input:focus{border-color:#5fb878;box-shadow:0 0 3px 0 #5fb878}.layui-country-selector-list{padding:5px 0;max-height:220px;overflow-x:hidden;overflow-y:auto}.layui-country-selector-list::-webkit-scrollbar{width:10px;height:10px}.layui-country-selector-list::-webkit-scrollbar-track{-webkit-box-shadow:inset 0 0 6px rgba(0,0,0,0.3);box-shadow:inset 0 0 6px rgba(0,0,0,0.3);border-radius:10px;background-color:#eee}.layui-country-selector-list::-webkit-scrollbar-thumb{border-radius:10px;-webkit-box-shadow:inset 0 0 6px rgba(0,0,0,0.5);box-shadow:inset 0 0 6px rgba(0,0,0,0.5);background-color:#ddd}.layui-country-selector-item{padding:0 10px;cursor:pointer;overflow:hidden;height:36px;font-size:14px;line-height:36px;position:relative}.layui-country-selector-item.empty{color:#ccc}.no-data-tip{height:36px;line-height:36px;font-size:14px;padding:0 10px;color:#ccc}.layui-country-selector-list.with-flag .layui-country-selector-item{padding-left:30px}.layui-country-selector-item:hover{background-color:#f5f5f5}.layui-country-selector-flag{position:absolute;width:16px;left:10px;top:-1px}.layui-country-selector-flag img{width:100%}.layui-country-selector-item.active{background-color:#5fb878;color:#fff}
`

const TPL = `
    <div class="layui-country-selector" lay-id="{{ d.id }}">
        <input type="text" class="layui-country-selector-field-input" name="{{ d.field }}" {{ d.enableEmpty ? '' : 'required' }}>
        <div class="layui-country-selector-title">
            <span class="layui-country-selector-show_name">{{ d.selected.name }}</span>
            <i class="layui-edge"></i>
        </div>
        <div class="layui-country-selector-body">
            {{# if (d.enableSearch) { }}
            <div class="layui-country-selector-search">
                <input type="text" class="layui-country-selector-search-input">
            </div>
            {{# } }}
            <dl class="layui-country-selector-list {{ d.showIcon ? 'with-flag' : '' }}" style="{{ d.height ? ('max-height: ' + d.height + 'px') : '' }}">
                {{# if (d.enableEmpty) { }}
                <dd class="layui-country-selector-item empty" {{ d.selected ? '' : 'active' }} data-value="">【空】</dd>
                {{# } }}
                {{# for (const country of d.countries) { }}
                <dd class="layui-country-selector-item {{ country.code === d.selected.code ? 'active' : '' }}" title="{{ country.name }}" data-value="{{ country.code }}">
                    {{# if (d.showIcon) { }}
                    <div class="layui-country-selector-flag">
                        <img src="{{ d.flagsPath }}flags/{{ country.code.toLowerCase() }}.png" alt="">
                    </div>
                    {{# } }}
                    <span>{{ country.name }}</span>
                </dd>
                {{# } }}
            </dl>
        </div>
    </div>
`

const DEFAULT_CONFIG = {
    elem: '',           // 选择的元素
    search: false,      // 是否开启搜索
    showIcon: false,    // 是否显示国旗
    value: '',          // 默认值（对应 COUNTRIES 中的 code）
    field: 'country',   // 表单提交字段名
    enableEmpty: false, // 是否允许为空，如果允许为空则会添加一个空的 option
    height: 0,          // List 的高度
}

function reportErr(msg, returnValue = false) {
    console.error(msg)

    return returnValue
}

layui.define(['form', 'jquery', 'laytpl'], function (exports) {
    const $ = layui.jquery,
        form = layui.form,
        LayTpl = layui.laytpl

    const modPath = layui.cache.modules.countrySelect
    const flagsPath = modPath.substring(0, modPath.lastIndexOf('countrySelect.js'))

    // 对外开放接口
    const obj = {
        render: function (options) {
            const entity = new CountrySelector($.extend({ flagsPath }, options))

            entity.render()

            return entity
        },
        getCountryList: function () {
            return COUNTRIES
        },
        getNameByCode: function (code) {
            const country = COUNTRIES.find(country => country.code === code)
            if (country) {
                return country.name
            }
            return ''
        }
    }

    function CountrySelector(options = {}) {
        this.init(options)
    }

    CountrySelector.prototype.render = function () {
        if (!this.el || this.el.length < 1) {
            return reportErr('未找到指定的元素')
        }
        this.setVal(this.config.value || (this.config.enableEmpty ? '' : COUNTRIES[0].code))

        // 生成模板
        const selected = this.getSelected() || { code: '', name: '' }
        this.createSelector({
            id: this.config.id,
            field: this.config.field || 'country',
            selected,
            enableSearch: this.config.search || false,
            showIcon: this.config.showIcon || false,
            countries: COUNTRIES,
            height: this.config.height || 0,
            enableEmpty: this.config.enableEmpty || false,
            flagsPath: this.config.flagsPath || ''
        })

        const that = this

        this.events()
    }

    // 事件监听
    CountrySelector.prototype.events = function() {
        // 常用选择器
        const BASE_SELECTOR = `.layui-country-selector[lay-id="${this.config.id}"]`
        const FIELD_INPUT = `${BASE_SELECTOR} > .layui-country-selector-field-input`
        const SEARCH_INPUT = `${BASE_SELECTOR} .layui-country-selector-search-input`
        const SELECTOR_ITEM = `${BASE_SELECTOR} .layui-country-selector-item`
        const SELECTOR_LIST = `${BASE_SELECTOR} .layui-country-selector-list`
        const SELECTOR_TITLE = `${BASE_SELECTOR} .layui-country-selector-title`
        const SELECTOR_SHOW_NAME = `${BASE_SELECTOR} .layui-country-selector-show_name`

        // 通过 jQuery 获取后的选择器
        const BASE_SELECTOR_EL = $(BASE_SELECTOR)
        const FIELD_INPUT_EL = $(FIELD_INPUT)
        const SEARCH_INPUT_EL = $(SEARCH_INPUT)
        const SELECTOR_ITEM_EL = $(SELECTOR_ITEM)
        const SELECTOR_LIST_EL = $(SELECTOR_LIST)
        const SELECTOR_TITLE_EL = $(SELECTOR_TITLE)
        const SELECTOR_SHOW_NAME_EL = $(SELECTOR_SHOW_NAME)

        const DOWN_KEY = 40,
              UP_KEY = 38,
              ENTER_KEY = 13,
              ESC_KEY = 27

        const that = this

        // 初始化值
        if (that.selected && that.selected.code) {
            FIELD_INPUT_EL.val(that.selected.code)
        }

        // 显示 body 部分
        const showBody = function () {
            if (!FIELD_INPUT_EL.is(':focus')) {
                FIELD_INPUT_EL.focus()
            }
            BASE_SELECTOR_EL.addClass('active')

            setScrollPos()
        },

        // 隐藏 body 部分
        hideBody = function () {
            SEARCH_INPUT_EL.val('')
            BASE_SELECTOR_EL.removeClass('active')
            search()

            // 隐藏成功返回 true
            return true
        },

        // 设置滚动条位置
        setScrollPos = function () {
            // 获取 active item
            const activeItem = $(SELECTOR_ITEM + '.active')
            if (activeItem.length <= 0) {
                return
            }

            SELECTOR_LIST_EL[0].scrollBy(0, activeItem.offset().top - SELECTOR_LIST_EL.offset().top - 5)
        },

        // 判断是否展开
        isOpened = function () {
            return BASE_SELECTOR_EL.hasClass('active')
        },

        // 展开/关闭 body
        toggleBody = function () {
            isOpened() && hideBody() || showBody()
        },

        // 选中 Item
        selectItem = function (el) {
            const value = $(el).data('value')

            that.setVal(value)

            $(el).addClass('active').siblings().removeClass('active')
            FIELD_INPUT_EL.val(value)
            SELECTOR_SHOW_NAME_EL.html(that.getShowName())
        },

        getSelectedEl = function () {
            return $(SELECTOR_ITEM + '.active')
        },

        getVirtualVal = function () {
            const selectedEl = getSelectedEl()
            if (selectedEl && selectedEl[0] && !selectedEl.hasClass('layui-hide')) {
                return selectedEl.data('value')
            }
            const itemsEl = $(SELECTOR_ITEM + ':not(.layui-hide)')
            if (itemsEl && itemsEl[0]) {
                return itemsEl.eq(0).data('value')
            }
            return ''
        },

        getItemIndexByVal = function (val) {
            return SELECTOR_ITEM_EL.index($(SELECTOR_ITEM + `[data-value="${val}"]`))
        },

        changeVirtualSelected = function (nextIndex) {
            console.log(nextIndex)
            SELECTOR_ITEM_EL.removeClass('active').eq(nextIndex).addClass('active')
            setScrollPos()
        },

        search = function (value = '') {
            if (!value) {
                SELECTOR_ITEM_EL.removeClass('layui-hide')
                return
            }
            SELECTOR_ITEM_EL.addClass('layui-hide')
            const likeCountries = COUNTRIES.filter(country => (new RegExp(value, 'i')).test(country.name))

            if (!likeCountries.length) {
                if ($(`${SELECTOR_LIST} .no-data-tip`).length <= 0) {
                    SELECTOR_LIST_EL.append('<div class="no-data-tip">无数据</div>')
                }
                return false
            } else {
                $(`${SELECTOR_LIST} .no-data-tip`).remove()
            }

            for (const country of likeCountries) {
                $(`${SELECTOR_ITEM}[data-value="${country.code}"]`).removeClass('layui-hide')
            }
        }

        // 展开/关闭 Selector
        SELECTOR_TITLE_EL.on('click', function (e) {
            e.stopPropagation()

            toggleBody()
        })

        // 选中
        SELECTOR_ITEM_EL.on('click', function () {
            selectItem(this)

            hideBody()
        })

        // 搜索
        if (that.config.search) {
            SEARCH_INPUT_EL.on('input', function () {
                const value = $(this).val()

                search(value)
                
            })
        }

        // 点击关闭
        $(document).on('click', `:not(${that.config.elem} *)`, function (e) {
            setTimeout(function () {
                if (!SEARCH_INPUT_EL.is(':focus')) {
                    hideBody()
                }
            })
        })
        
        FIELD_INPUT_EL.on('focus', function () {
            showBody()
        })
    }

    // 生成 Selector
    CountrySelector.prototype.createSelector = function(options) {
        let html = LayTpl(TPL).render(options)

        if (!document.querySelector('#layui-country-selector-style-' + options.id)) {
            html += `<style id="layui-country-selector-style-${options.id}">` + STYLES + '</style>'
        }

        this.el.html(html)
    }

    // 初始化
    CountrySelector.prototype.init = function(options) {
        // 设置 config
        this.config = $.extend(DEFAULT_CONFIG, options)

        // 设置 el
        this.el = options.elem ? $(options.elem) : null

        // 设置 id
        const elem = document.querySelector(options.elem)
        this.config.id = this.config.id || (elem ? elem.id : '')

        // 默认是关闭的
        this.opened = false
    }

    // 设置值
    CountrySelector.prototype.setVal = function(value) {
        const val = COUNTRIES.find(country => country.code === value)
        if (val) {
            this.selected = $.extend({}, val)
        } else {
            this.selected = null
        }
    }

    CountrySelector.prototype.getVal = function() {
        const selected = this.getSelected()
        if (selected) {
            return selected.code
        }
        return ''
    }

    CountrySelector.prototype.getShowName = function() {
        const selected = this.getSelected()
        if (selected) {
            return selected.name
        }
        return ''
    };

    CountrySelector.prototype.getSelected = function() {
        return this.selected || null
    };

    exports('countrySelect', obj)
})