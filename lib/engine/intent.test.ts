import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgeIntent } from './intent';

const BAD: [string, string][] = [
  ['movie wish', "This is the Nigerian Christmas movie I need somebody to produce A Nigerian Christmas romance about an independent, 30+ career-driven Igbo woman in tech who lives in Lagos or Abuja and travels home to the East for Christmas. While there, she meets a handsome, decent, hardworking Igbo man. Not an Odogwu paranran, please. Just a genuinely good-looking, charming, family-oriented man. I need the movie to capture EVERYTHING about Christmas in the East: the festivities, village celebrations, Ogene, markets, food, music, family gatherings, beautifully built mansions and all the Christmas excitement. I want the full experience! Her parents should be wealthy business owners in Aba, perhaps dealing in building materials or lace fabrics. The love interest, on the other hand, should be a man who studied engineering but resigned from his offshore job to take over his late father's spare-parts business. He's muscular and charming, with younger sisters in university whom he's very protective of. PLEASE, SOMEBODY MAKE THIS MOVIE!"],
  ['movie wish, short', 'I need somebody to produce this Nigerian Christmas movie about a woman who goes home to the East'],
  ['car hire commentary', 'Hard to give an exact count. Most people looking to hire a car in Port Harcourt just DM providers instead of posting publicly. Recent searches show far more people and companies advertising cars for hire than openly asking for one. Your Fidrich service is one of the active ones out there.'],
  ['business reply', 'Honestly, for this Optima, we will tell you to stick to the tyre change alone and leave the spacers. ... For a car that is mainly doing Lagos and Port Harcourt roads, that is not a trade I would make. ... We can source that for you at Whipcare and fit it properly, so you do not end up with a car that is lifted but driving crooked. ... Nine out of ten Optima owners who do this tell us they no longer need the spacer.'],
  ['holiday opinion', "When I'm on holiday in Nigeria, I want to have a tourist experience please. I want to be insulated from the everyday issues for the 4-7 days that I'd be spending there. A holiday to Port Harcourt should be no different from a trip to Tenerife in terms of relaxation and refreshment. So, I may stay at a hotel or AirBnB and have a driver on standby. No need for Mopol because that makes no sense."],
  ['cake advert', "For me, baking is more than just mixing ingredients and making cakes. It's about being intentional and ensuring that every client gets something truly worth their money. Size: 8 inches One layer Frosting: Whipped cream Flavour: Lemon cake Price: ₦35,500 Are you in Port Harcourt and looking for a beautiful cake? I'd be delighted to make your next cake! And most importantly, PLACE AN ORDER! Call/WhatsApp: 090741666658"],
  ['cake advert, short, fields only', 'Cake Details: Size: 8 inches (One Layer) Frosting: Whipped Cream Flavour: Lemon Cake Price: N35,500 Port Harcourt'],
  ['jacket picture', 'I need this NDC jacket for myself and any other campaign material I can lay my hands on. Where can I get this jacket please?'],
  ['stevia advert', 'Equal Stevia Are you looking for a sugar substitute? Equal Stevia is a 0-calorie natural sweetener made for your morning coffee, tea, smoothies and more. Just tear a stick, stir, and sip. Price: N12,000 📩Dm/Whatsapp https://api.whatsapp.com/send/?phone=2347063009197&text&type=phone_number&app_absent=0 Location: Port Harcourt'],
  ['announcement', "SATL is in Uyo! It's a good day my X family and I am so happy and proud to announce that SATL Freight is finally in Uyo, Akwa Ibom State. Almost ten years ago, we started SATL freight to meet the need of freight forwarding, haulage, and logistics."],
  ['testimonial', "A TRUSTWORTHY PLUG! Patronize peace of mind. I must sincerely commend Prof Eleniyan for an excellent customer experience. I ordered my phone from him in Ibadan, and it was successfully delivered to me here in Port Harcourt."],
  ['greeting', 'Merry Christmas Port Harcourt! Enjoy the festive season.'],
];

const GOOD = [
  'I need a plumber in Rumuokoro urgently, budget ₦20,000.',
  'Anyone who sells used laptops in Port Harcourt? Need one under 150k',
  'Looking for a 2 bedroom flat to rent in Woji, budget ₦1.5m',
  'Please recommend a reliable electrician in Trans Amadi',
  'Where can I buy a generator in Port Harcourt?',
  'Need a caterer for 100 guests in GRA this weekend',
  'Please recommend nice spots for lunch in Port Harcourt. Budget 700.',
  'I need to move out of abuloma. I really need to change environment for my own good. Maybe Woji or agip',
  'I’m looking for a professional videographer based in Port Harcourt, Rivers State urgently.',
  'Who knows where I can buy this parfum in Port Harcourt? Looking for an original, not from a fake seller',
];

for (const [name, text] of BAD) test(`rejects: ${name}`, () => assert.equal(judgeIntent(text).ok, false));
for (const text of GOOD) test(`keeps: ${text.slice(0, 40)}`, () => assert.equal(judgeIntent(text).ok, true, JSON.stringify(judgeIntent(text))));
