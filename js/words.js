// Commentary and banter. Each line is [Hindi, the same line in Roman letters].
const L = {
  start: [['नमस्कार दोस्तों! गली का सबसे बड़ा मैच शुरू हो रहा है!', 'Namaskar doston! Gully ka sabse bada match shuru ho raha hai!'], ['मौसम मस्त है, पिच सूखी है, और आंटी खिड़की पर है!', 'Mausam mast hai, pitch sukhi hai, aur aunty khidki par hai!']],
  startPro: [['नमस्कार! स्टेडियम खचाखच भरा हुआ है!', 'Namaskar! Stadium khachakhach bhara hua hai!']],
  trial: [['पहली बॉल ट्रायल बॉल! आउट नहीं होगा।', 'Pehli ball trial ball! Out nahi hoga.']],
  six: [['ये गया छक्का! बॉल सीधा अंधेरी!', 'Ye gaya chhakka! Ball seedha Andheri!'], ['छह रन! क्या मारा है, भाई साहब!', 'Chhe run! Kya maara hai, bhai saab!'], ['आसमान में! छोटू, बॉल लेके आ!', 'Aasmaan mein! Chhotu, ball leke aa!'], ['छक्का! मोहल्ले में शोर मच गया!', 'Chhakka! Mohalle mein shor mach gaya!']],
  four: [['चौका! रोक सको तो रोक लो!', 'Chauka! Rok sako to rok lo!'], ['चार रन! फील्डर देखते रह गए।', 'Chaar run! Fielder dekhte reh gaye.'], ['क्या टाइमिंग है! सीधा चार!', 'Kya timing hai! Seedha chaar!']],
  bowled: [['डंडे उड़ गए! बोल्ड!', 'Dande ud gaye! Bowled!'], ['घूम गया और ले गया! क्लीन बोल्ड!', 'Ghoom gaya aur le gaya! Clean bowled!']],
  caught: [['कैच! पकड़ लिया! बल्लेबाज़ वापस!', 'Catch! Pakad liya! Ballebaaz wapas!'], ['हवा में... और आउट!', 'Hawa mein... aur out!'], ['मक्खन जैसे हाथ नहीं, गोंद जैसे हाथ!', 'Makkhan jaise haath nahi, gond jaise haath!']],
  divecatch: [['उड़ता हुआ कैच! ये तो सुपरमैन निकला!', 'Udta hua catch! Ye to superman nikla!'], ['डाइव मारी और पकड़ लिया! अविश्वसनीय!', 'Dive maari aur pakad liya! Avishwasniya!']],
  tip: [['वन टिप वन हैंड! गली का कानून, आउट!', 'One tip one hand! Gully ka kanoon, out!'], ['एक टप्पा, एक हाथ, और खेल खतम!', 'Ek tappa, ek haath, aur khel khatam!']],
  runout: [['रन आउट! दूसरा रन था ही नहीं भाई!', 'Run out! Doosra run tha hi nahi bhai!'], ['सीधा थ्रो, और गया!', 'Seedha throw, aur gaya!']],
  lbw: [['पैर पे लगी! अंपायर की उंगली ऊपर!', 'Pair pe lagi! Umpire ki ungli upar!']],
  aunty: [['अरे बाप रे! आंटी के घर में गई बॉल!', 'Arre baap re! Aunty ke ghar mein gayi ball!'], ['भागो! आंटी आ रही है!', 'Bhaago! Aunty aa rahi hai!']],
  auntynear: [['आंटी की खिड़की के पास... गुस्सा बढ़ रहा है!', 'Aunty ki khidki ke paas... gussa badh raha hai!']],
  window: [['कांच टूटा! सब छुप जाओ!', 'Kaanch toota! Sab chhup jao!'], ['काँच गया! पापा को मत बताना!', 'Kaanch gaya! Papa ko mat batana!']],
  house: [['घर के अंदर! सीधा आउट!', 'Ghar ke andar! Seedha out!']], roof: [['छत पे गई! अब कौन चढ़ेगा?', 'Chhat pe gayi! Ab kaun chadhega?']],
  edge: [['बिल्डिंग के नीचे! जिसने मारा वो लाएगा!', 'Building ke neeche! Jisne maara wo laayega!']],
  track: [['पटरी पे गई बॉल! आउट!', 'Patri pe gayi ball! Out!']], train: [['बॉल चढ़ गई लोकल में! सीधा विरार!', 'Ball chadh gayi local mein! Seedha Virar!']],
  sea: [['समुंदर में! छह रन, और बॉल गीली!', 'Samundar mein! Chhe run, aur ball geeli!']], castle: [['रेत का किला तोड़ दिया! बच्चा रो रहा है, आउट!', 'Ret ka qila tod diya! Bachcha ro raha hai, out!']],
  office: [['प्रिंसिपल की खिड़की! कल पेरेंट्स को बुलाओ!', 'Principal ki khidki! Kal parents ko bulao!']], stall: [['दुकान पे लगी! भैया नाराज़, पर दो रन!', 'Dukaan pe lagi! Bhaiya naraaz, par do run!']], scooter: [['अंकल के स्कूटर पे! जल्दी रन लो!', 'Uncle ke scooter pe! Jaldi run lo!']],
  clothes: [['आंटी के कपड़ों में! डेड बॉल!', 'Aunty ke kapdon mein! Dead ball!']], tank: [['टंकी पे धड़ाम!', 'Tanki pe dhadaam!']],
  drop: [['अरे छोड़ दिया! इतना आसान कैच!', 'Arre chhod diya! Itna aasan catch!'], ['हाथ से फिसल गई! टीम से निकालो इसे!', 'Haath se phisal gayi! Team se nikaalo ise!']],
  dot: [['खाली बॉल। दबाव बन रहा है।', 'Khaali ball. Dabaav ban raha hai.'], ['कोई रन नहीं।', 'Koi run nahi.'], ['बढ़िया बॉल! हिला दिया!', 'Badhiya ball! Hila diya!']],
  miss: [['हवा में बल्ला घुमाया! बॉल कहाँ है भाई?', 'Hawa mein balla ghumaya! Ball kahan hai bhai?'], ['मिस! पंखा चला रहा है क्या?', 'Miss! Pankha chala raha hai kya?']],
  run1: [['एक रन, स्ट्राइक घुमाई।', 'Ek run, strike ghumayi.'], ['धक्का दिया और दौड़ पड़े।', 'Dhakka diya aur daud pade.']], run2: [['दो रन! तेज़ भागे!', 'Do run! Tez bhaage!'], ['दूसरा भी ले लिया! वाह!', 'Doosra bhi le liya! Wah!']],
  wide: [['वाइड बॉल! पड़ोसी के लिए थी क्या?', 'Wide ball! Padosi ke liye thi kya?']], noball: [['नो बॉल! लाइन देख के डालो!', 'No ball! Line dekh ke daalo!']], freehit: [['फ्री हिट! अब खुल के मारो!', 'Free hit! Ab khul ke maaro!']],
  saved: [['बच गया! इस बॉल पे आउट नहीं!', 'Bach gaya! Is ball pe out nahi!']], malik: [['मेरा बैट है, मैं आउट नहीं! वरना बैट लेके घर जाऊँगा!', 'Mera bat hai, main out nahi! Warna bat leke ghar jaunga!']],
  argue: [['अबे! आउट नहीं था! चीटिंग मत कर!', 'Abe! Out nahi tha! Cheating mat kar!']], argwin: [['ठीक है, ठीक है, नॉट आउट। खेलो!', 'Theek hai, theek hai, not out. Khelo!']], arglose: [['आउट मतलब आउट! चल निकल!', 'Out matlab out! Chal nikal!']],
  close: [['साँसें थम गई हैं! एकदम कांटे की टक्कर!', 'Saansein tham gayi hain! Ekdum kaante ki takkar!']], innings: [['पारी खत्म! अब दूसरी टीम की बारी!', 'Paari khatam! Ab doosri team ki baari!']],
  win: [['जीत गए! आज पार्टी, वड़ापाव तुम्हारी तरफ से!', 'Jeet gaye! Aaj party, vadapav tumhari taraf se!'], ['क्या मैच था! गली के राजा!', 'Kya match tha! Gully ke raja!']], lose: [['हार गए यार। कल फिर खेलेंगे!', 'Haar gaye yaar. Kal phir khelenge!']], tie: [['बराबरी! अब क्या होगा?', 'Barabari! Ab kya hoga?']],
  cow: [['रुको रुको! गाय आ गई!', 'Ruko ruko! Gaay aa gayi!']], visitor_scooter: [['साइड! साइड! स्कूटर आ रहा है!', 'Side! Side! Scooter aa raha hai!']], chai: [['चाय ब्रेक! गरम चाय!', 'Chai break! Garam chai!']], dog: [['मोती! बॉल मत ले जाना!', 'Moti! Ball mat le jaana!']], coolie: [['साइड दो भाई! सामान आ रहा है!', 'Side do bhai! Saamaan aa raha hai!']],
  bell: [['आखिरी घंटी! अब हर रन डबल!', 'Aakhri ghanti! Ab har run double!']],
};
export const SLEDGE = [['अंधे हो क्या?', 'Andhe ho kya?'], ['चश्मा लगा ले भाई!', 'Chashma laga le bhai!'], ['इसको तो मेरी दादी भी आउट कर दे!', 'Isko to meri daadi bhi out kar de!'], ['जल्दी कर, माँ बुला रही है!', 'Jaldi kar, maa bula rahi hai!'], ['आज तो गया तू!', 'Aaj to gaya tu!'], ['मार मार, हिम्मत है तो मार!', 'Maar maar, himmat hai to maar!'], ['बैट है या चम्मच?', 'Bat hai ya chammach?'], ['अगला विकेट पक्का!', 'Agla wicket pakka!'], ['लाइट जाने वाली है, जल्दी!', 'Light jaane wali hai, jaldi!'], ['सीधा डाल, ये कुछ नहीं करेगा!', 'Seedha daal, ye kuch nahi karega!']];
export const AUNTY = [['कितनी बार बोला है! यहाँ मत खेलो!', 'Kitni baar bola hai! Yahan mat khelo!'], ['बॉल नहीं मिलेगी! जाओ पढ़ाई करो!', 'Ball nahi milegi! Jao padhai karo!'], ['तुम्हारी मम्मी को बताती हूँ!', 'Tumhari mummy ko batati hoon!']];
export const ROGUE = [['अब देख मेरा हेलीकॉप्टर!', 'Ab dekh mera helicopter!'], ['दिमाग घूम गया है मेरा!', 'Dimaag ghoom gaya hai mera!'], ['ये बॉल सीधा चाँद पे!', 'Ye ball seedha chaand pe!']];
let last = '';
export const line = k => { const a = L[k]; if (!a) return null; let q; do q = a[Math.floor(Math.random() * a.length)]; while (a.length > 1 && q[1] === last); last = q[1]; return q; };
export const any = a => a[Math.floor(Math.random() * a.length)];
