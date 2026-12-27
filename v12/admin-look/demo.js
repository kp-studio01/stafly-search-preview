/* Test link only: made-up shops, posts, orders and team, answered in the browser.
   Nothing here reaches a server. Changes last until the page reloads. */
(function () {
  var now = Date.now(), M = 60000, H = 60 * M, D = 24 * H;
  function iso(t) { return new Date(t).toISOString(); }
  var ST = { goods: [["photo", "Shop photo"], ["place", "Place on the map"], ["kind", "Kind of shop"], ["items", "Items"], ["hours", "Opening hours"], ["delivery", "Delivery or pick up"], ["bank", "Bank account"]], bookable: [["photo", "Shop photo"], ["place", "Place on the map"], ["services", "Services"], ["hours", "Opening hours"]] };
  function steps(done, bk) { var all = ST[bk ? "bookable" : "goods"]; if (done == null) done = all.length; return { done: done, total: all.length, ready: done === all.length, steps: all.map(function (x, i) { return { id: x[0], t: x[1], ok: i < done }; }) }; }
  function shop(id, name, st, o) {
    o = o || {}; var bk = o.businessType === "bookable", on = st === "live" || st === "paused";
    return Object.assign({ sellerId: id, own: false, businessName: name, contactName: "", email: "", ownerPhone: "", businessType: "goods", location: "", createdAt: iso(now - 20 * D), status: st, approval: st === "review" ? "review" : st === "setup" ? "none" : st === "declined" ? "declined" : "approved",
      search: st === "live", fromSearch: true, area: "", spot: "", why: "", rating: { count: 0, avg: 0 },
      reviewRequestedAt: "", approvedAt: on ? iso(now - 18 * D) : "", note: "", whatsapp: false, phoneNumberId: "", waExpiresAt: "", waNumber: "", setup: steps(st === "setup" ? 2 : null, bk),
      replies30: 0, orders30: 0, sales30: 0, payout: null, waMonth: { replies: 0, templates: 0, free: 1000, saving: false, style: "auto" } }, o);
  }
  // the six made-up shops of the Search test link, with their own items, photos, posts and comments (mkdemo.js writes them in)
  var MADE = [{"id":"chopyard","name":"Chop Yard","kind":"food","tag":"Rice, grill and shawarma","rating":[86,4.7],"who":"Kemi Adeola","phone":"2348000000102","area":"moremi","spot":"Behind the hall, beside the car park","pin":"7.52014,4.51790","bank":["Opay","1190"],"note":"Busiest at lunch, 12 to 2.","open":[540,1260],"fee":500,"pickup":1,"cats":["Rice","Grill","Shawarma","Small chops","Drinks"],"items":[["Jollof rice and dodo",2500,"jollof-dodo",0],["Jollof and chicken",3000,"jollof-chicken",0],["Jollof and kebab",4500,"jollof-kebab",0],["Rice, stew and meat",3200,"rice-stew",0],["Rice and chicken",3300,"rice-chicken",0],["Vegetable fried rice",2300,"fried-rice",0],["Fried rice and beef",3800,"fried-rice-beef",0],["Curry chicken rice",4000,"yellow-rice",0],["Stir-fry spaghetti",2500,"spaghetti",0],["Peppered wings (10)",6000,"wings",1],["Wings and crisps",4200,"wings-crisps",1],["Grilled chicken",4500,"grilled-chicken",1],["Beef kebab (2 sticks)",3000,"kebab",1],["Grilled mackerel",5000,"grilled-fish",1],["Crispy chicken (4)",5200,"crispy-chicken",1],["Chicken shawarma",3000,"chicken-shawarma",2],["Beef shawarma",3000,"beef-shawarma",2],["Shawarma platter",9500,"shawarma-platter",2],["Samosa (10)",2000,"samosa",3],["Spring rolls (10)",2000,"spring-rolls",3],["Chips",1500,"chips",3],["Zobo",1000,"zobo",4],["Watermelon juice",1500,"watermelon",4],["Orange juice",1500,"orange",4],["Strawberry smoothie",2500,"strawberry-smoothie",4],["Banana smoothie",2500,"banana-smoothie",4]],"live":[[4,["serving"],34,"Jollof just came out of the pot. Chicken or beef?",[["Ada Nwosu",1,"Just got mine. Still hot!",[],3],["Samuel Kalu",2,"Do you deliver to Awo?",[[1,"Yes we do, ₦500. It gets to you in about 20 minutes."]],0],["Femi Ojo",3,"How much is a plate?",[[2,"₦2,500 with dodo, ₦3,000 with chicken."]],0],["Blessing Udo",4,"I ordered for five people in my room last week and everything was complete. The rice was hot, the chicken was big and nothing spilled. Please add more plantain next time, we finished it before the rice. I am ordering again today.",[],6]]],[190,["pots"],52,"In the kitchen since 8. Lunch is ready from 12.",[["Funke Ola",22,"Is there fried rice today?",[],0],["Halima Sani",82,"What time do you close?",[[80,"9 PM, every day."]],0]]]],"posts":[[1584,["crispy-plate"],58,"Crispy chicken, chips and two dips. This is how we serve it when you eat here.",[["Femi Ojo",1300,"Is it very spicy?",[[1290,"A little. Tell us if you want it mild."]],0],["Bisi Lawal",1450,"I dream about this chicken",[],8]]],[4608,["party-trays"],71,"We cooked for a birthday in ETF yesterday. Party trays from ten plates, tell us one day before.",[["Mariam Bello",4100,"How much is a tray for 20 people?",[[4080,"From ₦48,000, it depends on the meat. Send us the date in a chat."]],0]]],[9216,["lunch-box"],38,"Lunch boxes for your office or your class. Order before 10 and we bring them all at once.",[]],[13680,["grill-board"],96,"The weekend board for four: beef, wings, chips and three sauces. Fridays and Saturdays only.",[["Samuel Kalu",9800,"Four people, really?",[[9790,"Three, if you are very hungry 😄"]],6]]],[22032,["chilli-chicken"],44,"Chilli chicken with white rice. It bites a little.",[]],[32544,["takeaway"],27,"Packed so that nothing spills, all the way to your hall.",[]]]},{"id":"tomi","name":"Whisked by Tomi","kind":"food","tag":"Cakes, cupcakes and small bakes","rating":[41,4.9],"who":"Tomi Alabi","phone":"2348000000104","area":"buka","spot":"Shop 4","pin":"7.51651,4.51451","bank":["Kuda","7703"],"open":[480,1140],"fee":700,"pickup":1,"cats":["Cakes","Cupcakes","Small bakes"],"items":[["Chocolate drip cake",28000,"choc-drip",0],["Berry drip cake",34000,"berry-drip",0],["Triple chocolate cake",26000,"triple-choc",0],["Baked cheesecake",30000,"strawberry-cheesecake",0],["Raspberry mirror cake",32000,"raspberry-mirror",0],["Caramel cheesecake",27000,"caramel-cheesecake",0],["Black forest cake",33000,"black-forest",0],["Vanilla crumb cake",24000,"vanilla-crumb",0],["Small cake for two",9500,"mini-choc",0],["Chocolate slice",2800,"choc-slice",0],["Cupcake box (6)",9000,"cupcake-box",1],["Choco berry cupcake",1800,"berry-cupcake",1],["Hazelnut cupcake",1500,"hazelnut-cupcake",1],["Raspberry cupcake",1800,"raspberry-cupcake",1],["Doughnuts (6)",6000,"doughnuts",2],["Cinnamon roll",1500,"cinnamon-roll",2],["Eclairs (4)",6000,"eclairs",2],["Banana bread",5500,"banana-bread",2],["Brownies (6)",4500,"brownies",2],["Chocolate cookies (5)",3500,"cookies",2],["Cookie box",12000,"cookie-box",2]],"live":[[22,["doughnut-box"],41,"Doughnuts just got glazed. 4 boxes left.",[["Uche Nnadi",17,"Keep one for me please",[[15,"Done, your name is on it."]],0],["Joy Akpan",19,"Do you have sprinkles only?",[[18,"Yes, tell me in the chat."]],0],["Rita Umeh",20,"😍😍",[],2]]]],"posts":[[2304,["white-cheesecake"],61,"White cheesecake with whatever fruit the market had today.",[["Ngozi Eze",1900,"Can you write a name on it?",[[1890,"Yes, up to 12 letters."]],0]]],[5904,["three-cupcakes"],83,"Cupcakes in your own colours. From twelve pieces, order two days before.",[["Uche Nnadi",5200,"Can I get 12 for Sunday?",[[5180,"Yes. Order today and you have them on Sunday morning."]],0]]],[11232,["in-the-box"],49,"Packed and on its way to a birthday in Fajuyi.",[]],[17856,["doughnut-stack"],57,"You asked for small ones. Here they are, on Fridays only.",[]],[27216,["berry-cake"],74,"This one was for a graduation. Three layers, berries on top.",[]]]},{"id":"sole","name":"Sole Kiosk","kind":"fashion","tag":"Sneakers you can try on first","rating":[33,4.6],"who":"Segun Ola","phone":"2348000000106","area":"awo","spot":"Block 7","pin":"7.52008,4.51402","bank":["Moniepoint","2246"],"open":[600,1200],"fee":500,"pickup":1,"cats":["Sneakers","Slip-ons","For ladies","For the office"],"items":[["White canvas",14000,"white-canvas",0],["White knit runners",24500,"white-knit",0],["White/brown runners",26000,"white-brown",0],["Grey sock sneakers",22000,"grey-sock",0],["Black knit runners",23000,"black-knit",0],["Navy knit sneakers",21000,"navy-knit",0],["White/green runners",25000,"white-green",0],["Red fade runners",27000,"red-fade",0],["Navy star slip-ons",12500,"star-slip-on",1],["Painted slip-on",13500,"painted-slip-on",1],["Brown house slides",7500,"brown-slides",1],["Painted flats",9500,"painted-flats",2],["Woven heels",15000,"woven-heels",2],["Silver glitter heels",19500,"glitter-heels",2],["Platform heels",26000,"platform-heels",2],["Brown leather shoes",32000,"brown-formal",3]],"live":[[18,["four-pairs"],29,"Restock: white canvas in 38 to 45, ₦14,000. Come and try them on.",[["Victor Ade",8,"Do you have 42?",[[7,"Yes, two pairs in 42."]],0],["Zainab Musa",11,"Is 38 a small 38?",[[10,"No, it is a normal 38. Come and try it."]],0]]]],"posts":[[576,["canvas-pile","hanging"],63,"New sneakers just landed. White, black, navy and red, sizes 38 to 46, all checked by hand. Come and try them on in Awolowo Hall, Block 7, any time after 10 AM. I also bring them to every hall for ₦500. Send me your size first, so I can keep your pair.",[["Daniel Etim",44,"Size 43?",[[43,"Yes, two pairs in 43."]],0],["Victor Ade",131,"Can I try them on first?",[[130,"Of course. Block 7, after 10 AM."],[129,"On my way","Victor Ade"],[118,"I am here, just knock."],[90,"Got them. They fit perfectly 🔥","Victor Ade"]],4],["Moyo Lawson",212,"Do you come to Moremi?",[[211,"Yes, ₦500 to every hall."]],0]]],[3456,["on-red"],88,"White and brown runners, ₦26,000. Sizes 41 to 45.",[["Kunle Bello",3100,"Do they run small?",[[3090,"No, take your normal size."]],0]]],[7488,["marble"],52,"White and green, sizes 39 to 44. They went in two days last time.",[]],[12528,["navy-on-yellow"],47,"Navy knit, ₦21,000. You can wash them.",[]],[17568,["match-day"],71,"Red fade runners. For the field, the gym and the 8 AM lecture you are late for.",[]],[25200,["flats-white"],35,"Painted flats for ladies, ₦9,500. Sizes 37 to 41.",[]]]},{"id":"wura","name":"Wura Closet","kind":"fashion","tag":"Clothes and bags, new every Friday","rating":[57,4.8],"who":"Wuraola Ige","phone":"2348000000108","area":"alumni","spot":"The green container","pin":"7.52240,4.51768","bank":["Access Bank","6032"],"open":[660,1200],"fee":500,"pickup":1,"cats":["Tops","Dresses","Jeans and coats","Bags","Extras"],"items":[["Camel T-shirt",6000,"camel-tee",0],["Cream T-shirt",6000,"cream-tee",0],["Sage sweatshirt",9500,"sage-sweatshirt",0],["Pink knit set",14000,"pink-knit",0],["Black tie blouse",11500,"tie-blouse",0],["Yellow wrap dress",15000,"wrap-dress",1],["Blue halter dress",14500,"halter-dress",1],["Lilac flower gown",48000,"lilac-gown",1],["Blue jeans",12000,"jeans",2],["Belted coat",24000,"belted-coat",2],["Wine tote bag",16500,"wine-tote",3],["Burgundy duffel",19000,"burgundy-duffel",3],["Green tote bag",21000,"green-tote",3],["Tan buckle bag",18500,"tan-buckle",3],["Navy saddle bag",13000,"navy-saddle",3],["Brown shoulder bag",12500,"shoulder-bag",3],["Mint chain bag",9000,"mint-chain-bag",3],["Pink chain bag",9000,"pink-chain-bag",3],["Straw bag",8500,"straw-bag",3],["Sunglasses",3500,"sunglasses",4],["Tan lace-up boots",23000,"tan-boots",4]],"live":[[9,["new-rail"],47,"40 new pieces just went up on the rail. First come, first served.",[["Joy Akpan",5,"Is there anything in size 16?",[[4,"Yes, the wrap dresses and the white tops."]],0],["Amina Yusuf",7,"I am coming!!",[],2]]],[130,["white-tops"],33,"White linen tops came in too. Sizes 8 to 16.",[["Rita Umeh",118,"How much?",[[116,"₦8,000 each, two for ₦15,000."]],0]]]],"posts":[[1872,["two-bags"],56,"Burgundy or dusty pink? Both are here, from ₦19,000.",[["Amina Yusuf",1500,"Is the burgundy one still there?",[[1490,"Yes, three left. Tap Chat to order and I will keep one for you."]],0],["Joy Akpan",1700,"So beautiful 😍",[],2],["Mariam Bello",1720,"Does it close with a zip?",[[1700,"Yes, and it has a small pocket inside."]],3]]],[6624,["yellow-skirt"],64,"One rail, one week of outfits. Tell me what you like and I put it together for you.",[]],[11664,["two-totes"],41,"Brown and light blue. A laptop, a charger and your lunch fit in.",[["Tobi Oyelaran",9800,"Is there one in black?",[[9780,"Black comes on Friday."]],0]]],[19296,["jackets"],29,"Jackets for the cold mornings, from ₦16,000.",[]],[29808,["shop-rail"],52,"This is us. The green container beside Alumni Hall, open from 11.",[]]]},{"id":"irun","name":"Irun by Zee","kind":"beauty","tag":"Braids and twists that last","rating":[72,4.9],"book":1,"who":"Zee Musa","phone":"2348000000111","area":"mozambique","spot":"Block B, Room 9","pin":"7.52237,4.51353","bank":["Opay","8815"],"open":[540,1140],"fee":1500,"cats":["Braids","Twists and care"],"items":[["Knotless braids",22000,"knotless",0,300],["Boho braids",26000,"boho",0,330],["Box braids",16000,"box-braids",0,240],["Cornrow ponytail",9000,"cornrows",0,150],["Two-colour ponytail",14000,"two-colour",0,180],["Purple braids",24000,"purple",0,300],["Waist-length twists",24000,"long-twists",1,300],["Colour twists",20000,"colour-twists",1,240],["Wash and treatment",6000,"wash",1,60]],"live":[[35,["knotless-back"],37,"Somebody moved to Monday, so 1 PM tomorrow is free. Boho or knotless.",[["Ngozi Eze",26,"How long does it take?",[[24,"About five hours. Come with your hair washed."]],0],["Sade Coker",31,"Can I still take it?",[[29,"Yes! Tap Book on the style you want."]],0]]]],"posts":[[1872,["twists-back"],91,"Waist-length twists. Four packs of hair, and they weigh nothing.",[["Zainab Musa",1500,"The same for me, Saturday?",[[1490,"Saturday 1 PM is free. Tap Book on my page."]],0]]],[5616,["curly-ends"],66,"Boho braids with curly ends. Hair included, ₦26,000.",[]],[9504,["purple-post"],58,"Purple that turns to copper. We mixed three colours for this one.",[["Halima Sani",8800,"Does the colour wash out?",[[8790,"No, the colour is in the hair I add. Yours stays as it is."]],5]]],[14976,["fire"],74,"Orange to yellow. She said \"make it loud\".",[]],[24192,["garden"],43,"Box braids, shoulder length. Four hours, and she slept through two.",[]],[34848,["colour-post"],39,"Every colour in the shop. Bring me your craziest idea.",[]]]},{"id":"fullbar","name":"Fullbar Gadgets","kind":"gadgets","tag":"Chargers, sound and small gadgets","rating":[9,4.4],"who":"Seyi Ojo","phone":"2348000000112","area":"sub","spot":"Shop 14","pin":"7.51825,4.52200","bank":["GTBank","4470"],"open":[540,1200],"fee":500,"pickup":1,"cats":["Headphones","Earphones","Charging","More gadgets"],"items":[["Green headphones",16500,"green-headphones",0],["Lilac headphones",24000,"lilac-headphones",0],["Black headphones",18500,"black-headphones",0],["White headphones",9500,"white-headphones",0],["White earbuds",15000,"white-earbuds",1],["Earbuds with red case",21000,"earbuds-red-case",1],["Wired earphones",3500,"wired-earphones",1],["Fast charger",14500,"fast-charger",2],["Power bank",18000,"power-bank",2],["Wireless charger",9000,"wireless-charger",2],["Travel set",32000,"travel-set",2],["Strong USB cable",4000,"strong-cable",2],["Mini speaker",12500,"mini-speaker",3],["Sport watch",28000,"sport-watch",3],["Colour keyboard",38000,"rgb-keyboard",3],["Phone gimbal",52000,"phone-gimbal",3]],"live":[],"posts":[[2592,["desk-set"],36,"Charger, earphones and a clean desk. The rest is up to you.",[["Emeka Obi",2400,"Does it come with a cable?",[[2390,"The travel set does. The charger alone is ₦14,500."]],0]]],[6768,["green-close"],44,"Green headphones, ₦16,500. The buttons are on the side, so you find them in the dark.",[]],[13392,["speaker-tree"],51,"Mini speaker, ₦12,500. Hang it anywhere.",[["Tobi Oyelaran",12000,"How long does the battery last?",[[11990,"About 8 hours. Come and listen to it in SUB."]],0]]],[21744,["yellow-pair"],23,"White headphones with a wire, ₦9,500. For people who always forget to charge.",[]]]}], PIC = "../seller/shops/", RULES = {"liveHours":[24,1,72],"postDays":[30,1,90],"liveADay":[10,1,30],"postsADay":[10,1,30],"posts":[30,1,60],"reports":[3,1,20],"downs":[3,1,20],"downDays":[30,7,90],"stopDays":[7,1,90],"know":[30,0,100],"like":[25,0,100],"fresh":[20,0,100],"good":[15,0,100],"near":[10,0,100],"apart":[4,0,10],"fair":[5,0,20]}, REASONS = {"scam":"Scam or fake","wrong":"Wrong price or item","nude":"Nudity or sex","hate":"Violence or hate","illegal":"Illegal or dangerous","rude":"Rude or bullying","spam":"Spam","other":"Something else"};
  function made(m) {
    return shop(m.id, m.name, "live", { kind: m.kind, rating: { count: m.rating[0], avg: m.rating[1] }, tagline: m.tag, logo: PIC + m.id + "/logo.webp", cover: PIC + m.id + "/cover.webp", businessType: m.book ? "bookable" : "goods", contactName: m.who, email: m.id + "@example.test", ownerPhone: m.phone, area: m.area, spot: m.spot, note: m.note || "", payout: { bankName: m.bank[0], accountEnd: m.bank[1], accountName: m.who.toUpperCase() } });
  }
  var sellers = [
    shop("seller1", "Foodhunt", "live", { kind: "food", tagline: "Test shop on Stafly", own: true, fromSearch: false, contactName: "Peter", email: "hello@foodhunt.test", ownerPhone: "2348000000101", area: "moremi", spot: "Shop 2", whatsapp: true, phoneNumberId: "PNID_SELLER1", waNumber: "0800 000 0190", waMonth: { replies: 412, templates: 0, free: 1000, saving: false, style: "auto" }, replies30: 412, payout: { bankName: "GTBank", accountEnd: "4821", accountName: "FOODHUNT KITCHEN" } }),
    shop("tolu", "Glow by Tolu", "review", { kind: "beauty", tagline: "Braids, lashes and nails near New Buka", logo: "tolu/logo.jpg", cover: "tolu/cover.jpg", businessType: "bookable", contactName: "Tolu Bello", email: "tolu@example.test", ownerPhone: "2348000000103", area: "buka", spot: "Shop 4, beside the ATM", reviewRequestedAt: iso(now - 12 * M), createdAt: iso(now - 5 * H) }),
    shop("shawarma", "Shawarma Spot", "review", { kind: "food", tagline: "Hot shawarma till 10pm", logo: "food/shawarma.jpg", contactName: "Kunle Ajayi", email: "spot@example.test", ownerPhone: "2348000000105", area: "fajuyi", spot: "In front of Fajuyi Hall", reviewRequestedAt: iso(now - 3 * H), createdAt: iso(now - 26 * H), payout: { bankName: "Moniepoint", accountEnd: "5518", accountName: "KUNLE AJAYI" } }),
    shop("sweet", "Sweet Tooth Bakes", "setup", { kind: "food", contactName: "Ronke Alli", email: "sweettooth@example.test", ownerPhone: "2348000000109", area: "alumni", spot: "Shop 8", setup: steps(4), createdAt: iso(now - 1 * D) }),
    shop("gadgets", "Kunle Gadgets", "declined", { kind: "gadgets", contactName: "Kunle Dare", email: "kunle@example.test", ownerPhone: "2348000000110", area: "etf", spot: "Shop 3", why: "Add photos of your real items.", createdAt: iso(now - 4 * D), payout: { bankName: "Opay", accountEnd: "3307", accountName: "KUNLE DARE" } }),
    shop("cuts", "Fresh Cuts Barbers", "paused", { kind: "services", businessType: "bookable", contactName: "Femi Ola", email: "cuts@example.test", ownerPhone: "2348000000107", area: "angola", spot: "Shop 6" }),
    shop("wraps", "Mide Gift Wraps", "left", { kind: "services", tagline: "Gifts wrapped while you wait", contactName: "Mide Lawson", email: "mide@example.test", ownerPhone: "2348000000119", area: "etf", spot: "Shop 11", leftAt: now - 2 * D, approvedAt: iso(now - 15 * D), payout: { bankName: "Kuda", accountEnd: "7042", accountName: "MIDE LAWSON" } })
  ];
  sellers.splice.apply(sellers, [1, 0].concat(MADE.map(made)));
  // what a shop sells, its hours and how things get to the buyer
  var wk = function (a) { return a.reduce(function (o, x) { x[0].forEach(function (d) { o.push({ day: d, open: x[1], close: x[2] }); }); return o; }, []); }, it = function (n, p, img, mins, cat) { return { name: n, price: p, img: img || "", cat: cat || "", mins: mins || 0 }; }, all7 = [1, 2, 3, 4, 5, 6, 0];
  // a big salon: more than 200 services in its own categories
  var bigCats = ["Braids", "Twists", "Cornrows", "Ponytails", "Wigs", "Natural hair", "Kids", "Nails", "Hands and feet", "Lashes", "Brows", "Make-up"];
  var bigList = function () {
    var o = [], add = function (cat, n, p, mins, img) { o.push(it(n, p, img ? "tolu/" + img + ".jpg" : "", mins, cat)); };
    [["Knotless braids", 15000, 240, "knotless"], ["Boho braids", 18000, 300, "boho"], ["Fulani braids", 12000, 180, "fulani"]].forEach(function (x) { add("Braids", x[0], x[1], x[2], x[3]); });
    add("Ponytails", "Sleek ponytail", 6000, 60, "ponytail"); add("Nails", "Coffin nails", 5000, 90, "coffin"); add("Nails", "Stiletto nails", 5500, 90, "stiletto");
    var size = [["Small", 4000, 60], ["Medium", 2000, 30], ["Large", 0, 0]];
    [["shoulder length", 0, 0], ["mid-back length", 2500, 30], ["waist length", 5000, 60]].forEach(function (l) { size.forEach(function (z) {
      [["knotless braids", 13000, 180, "knotless"], ["boho braids", 16000, 240, "boho"], ["box braids", 11000, 180], ["Fulani braids", 11000, 150, "fulani"], ["lemonade braids", 12000, 150]].forEach(function (x) { add("Braids", z[0] + " " + x[0] + ", " + l[0], x[1] + z[1] + l[1], x[2] + z[2] + l[2], x[3]); });
    }); });
    [["shoulder length", 0, 0], ["waist length", 4000, 60]].forEach(function (l) { size.forEach(function (z) { [["passion twists", 12000], ["Senegalese twists", 13000], ["spring twists", 11000], ["Marley twists", 11500]].forEach(function (x) { add("Twists", z[0] + " " + x[0] + ", " + l[0], x[1] + z[1] + l[1], 180 + z[2] + l[2]); }); }); });
    ["Straight back cornrows", "Stitch cornrows", "Zigzag cornrows", "Feed-in cornrows"].forEach(function (n, i) { [4, 6, 8, 10].forEach(function (k) { add("Cornrows", n + ", " + k + " lines", 3000 + i * 1000 + k * 250, 45 + k * 6); }); });
    [16, 20, 24, 28].forEach(function (k, i) { [["Sleek ponytail", 7000, "ponytail"], ["High ponytail", 7500], ["Low ponytail", 7000, "ponytail"], ["Curly ponytail", 8500]].forEach(function (x) { add("Ponytails", x[0] + ", " + k + " inches", x[1] + i * 1500, 60 + i * 15, x[2]); }); });
    [["Wig install", 7000], ["Frontal install", 10000], ["Closure install", 8000], ["Wig wash and style", 5000], ["Wig colouring", 9000]].forEach(function (x) { add("Wigs", x[0] + ", short", x[1], 90); add("Wigs", x[0] + ", long", x[1] + 3000, 120); });
    [["Wash and blow dry", 4000, 45], ["Silk press", 8000, 90], ["Deep conditioning", 5000, 60], ["Trim", 2000, 20], ["Hair colour", 12000, 120], ["Scalp treatment", 6000, 60], ["Bantu knots", 5000, 90], ["Finger coils", 7000, 120], ["Loc retwist", 7000, 120], ["Starter locs", 15000, 180]].forEach(function (x) { add("Natural hair", x[0], x[1], x[2]); });
    [["Kids\u2019 cornrows", 2500, 60], ["Kids\u2019 box braids", 5000, 120], ["Kids\u2019 twists", 4500, 90], ["Kids\u2019 ponytail", 3000, 45], ["Kids\u2019 wash and dry", 2000, 30], ["School hair", 1500, 45]].forEach(function (x) { add("Kids", x[0], x[1], x[2]); });
    [["plain colour", 0], ["French tip", 1500], ["nail art", 3000]].forEach(function (d) { [["Short", 0], ["Medium", 1000], ["Long", 2000]].forEach(function (z) { [["coffin nails", 4500, "coffin"], ["stiletto nails", 5000, "stiletto"], ["almond nails", 4500], ["square nails", 4000]].forEach(function (x) { add("Nails", z[0] + " " + x[0] + ", " + d[0], x[1] + z[1] + d[1], 60 + d[1] / 100, x[2]); }); }); });
    [["Manicure", 3000, 40], ["Gel manicure", 5000, 60], ["Pedicure", 4000, 45], ["Spa pedicure", 7000, 75], ["Manicure and pedicure", 6500, 80], ["Gel polish on toes", 3500, 40], ["Nail repair", 800, 15], ["Acrylic removal", 2000, 30]].forEach(function (x) { add("Hands and feet", x[0], x[1], x[2]); });
    [["Classic lashes", 7000], ["Hybrid lashes", 9000], ["Volume lashes", 11000], ["Wispy lashes", 10000]].forEach(function (x) { ["short", "medium", "long"].forEach(function (l, i) { add("Lashes", x[0] + ", " + l, x[1] + i * 1000, 90 + i * 15); }); });
    [["Lash refill", 5000, 60], ["Lash removal", 2000, 30]].forEach(function (x) { add("Lashes", x[0], x[1], x[2]); });
    [["Brow shaping", 1500, 15], ["Brow tint", 3000, 30], ["Brow lamination", 7000, 60], ["Microblading", 45000, 150], ["Brow threading", 2000, 20]].forEach(function (x) { add("Brows", x[0], x[1], x[2]); });
    [["Birthday make-up", 12000, 90], ["Bridal make-up", 60000, 180], ["Graduation make-up", 12000, 90], ["Owambe make-up", 15000, 90], ["Photoshoot make-up", 18000, 120], ["Soft glam", 10000, 75], ["Full glam", 14000, 90], ["Make-up class, one day", 25000, 240]].forEach(function (x) { add("Make-up", x[0], x[1], x[2]); });
    return o;
  };
  var INFO = {
    seller1: { pin: "7.51960,4.52290", hours: wk([[all7, 540, 1260]]), delivery: { on: true, fee: 300, zones: [], pickup: true }, items: [it("Fried rice and turkey", 3000), it("Jollof rice and chicken", 2500), it("Bottled water", 200)] },
    tolu: { pin: "7.51722,4.51464", hours: wk([[[1, 2, 3, 4, 5], 540, 1140], [[6], 600, 960]]), delivery: { on: true, fee: 1500, zones: [], pickup: false }, cats: bigCats, items: bigList() },
    shawarma: { pin: "7.51990,4.52060", hours: wk([[all7, 720, 1320]]), delivery: { on: true, fee: 300, zones: [500], pickup: true }, items: [it("Chicken shawarma", 3000, "food/shawarma.jpg"), it("Beef shawarma", 3000), it("Shawarma with double sausage", 3800)] },
    sweet: { pin: "7.51790,4.52210", hours: null, delivery: { on: false, fee: null, zones: [], pickup: false }, items: [it("Meat pie", 700)] },
    gadgets: { pin: "7.52010,4.51790", hours: null, delivery: { on: false, fee: null, zones: [], pickup: true }, items: [it("Phone charger", 4500), it("Earpiece", 2500)] },
    cuts: { pin: "", hours: wk([[[1, 2, 3, 4, 5, 6], 540, 1200]]), delivery: { on: false, fee: null, zones: [], pickup: false }, items: [it("Low cut", 1500, "", 30), it("Shave", 1000, "", 15)] },
    wraps: { pin: "7.52020,4.51800", hours: wk([[[1, 2, 3, 4, 5, 6], 600, 1080]]), delivery: { on: false, fee: null, zones: [], pickup: true }, items: [it("Small box, wrapped", 1500), it("Large box, wrapped", 3000)] }
  };
  MADE.forEach(function (m) { INFO[m.id] = { pin: m.pin, hours: wk([[all7, m.open[0], m.open[1]]]), delivery: { on: true, fee: m.fee, zones: [], pickup: !!m.pickup }, cats: m.cats, items: m.items.map(function (x) { return it(x[0], x[1], PIC + m.id + "/" + x[2] + ".webp", x[4] || 0, m.cats[x[3]]); }) }; });
  var SH = {}; sellers.forEach(function (s) { SH[s.sellerId] = s; });
  function order(ref, sid, buyer, phone, items, fee, stage, paidAgo, o) {
    var paid = now - paidAgo, tl = [{ s: "placed", at: iso(paid - 2 * M) }, { s: "paid", at: iso(paid) }];
    var at = { accepted: 6 * M, ready: 25 * M, on_the_way: 30 * M, delivered: 48 * M, declined: 9 * M };
    ["accepted", "ready", "on_the_way", "delivered"].forEach(function (k) { if (stage === k || (stage === "delivered" && k !== "delivered" && k !== "ready") || (stage === "on_the_way" && k === "accepted") || (stage === "ready" && k === "accepted")) tl.push({ s: k, at: iso(paid + at[k]) }); });
    if (stage === "declined") tl.push({ s: "declined", at: iso(paid + at.declined) });
    tl.sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); });
    var total = fee; items.forEach(function (i) { total += i.price * i.qty; });
    return Object.assign({ ref: ref, sid: sid, shop: SH[sid].businessName, buyer: buyer, phone: phone, hall: "", pickup: false, note: "", items: items, total: total, fee: fee, status: "paid", stage: stage, paidVia: "card", group: "",
      createdAt: iso(paid - 2 * M), paidAt: iso(paid), timeline: stage === "pending" ? [tl[0]] : tl }, o || {});
  }
  var J = function (n, p, q) { return { name: n, price: p, qty: q || 1 }; };
  var orders = [
    order("SW-CHOP-Q7R2KD", "chopyard", "Chidera Okafor", "2348030000201", [J("Jollof and chicken", 3000, 2)], 500, "paid", 24 * M, { hall: "Moremi Hall", note: "Spot: Block C, Room 12 | Pin: https://maps.google.com/?q=7.51960,4.52290 | Extra pepper, please" }),
    order("SW-SELL-H4M8NA", "seller1", "Ifeoluwa Ade", "2348030000202", [J("Fried rice and turkey", 3000)], 300, "accepted", 2 * H + 10 * M, { hall: "Fajuyi Hall", note: "Spot: Block 4, Room 210" }),
    order("SW-CHOP-B3C9LP", "chopyard", "Bisi Lawal", "2348030000203", [J("Grilled mackerel", 5000)], 500, "declined", 70 * M, { hall: "Mozambique Hall", paidVia: "transfer" }),
    order("SW-FULL-T6W1ZE", "fullbar", "Kunle Bello", "2348030000204", [J("Strong USB cable", 4000, 2)], 0, "ready", 35 * M, { pickup: true }),
    order("SW-SELL-K2D5RU", "seller1", "Tolu Adeyemi", "2348030000205", [J("Jollof rice and chicken", 2500), J("Bottled water", 200, 2)], 300, "on_the_way", 22 * M, { hall: "Awolowo Hall", note: "Spot: Block 2, Room 8 | Call when you reach the gate" }),
    order("SW-WURA-N8P4AX", "wura", "Amaka Eze", "2348030000206", [J("Yellow wrap dress", 15000)], 0, "accepted", 3 * H, { pickup: true }),
    order("SW-CHOP-F1G7HS", "chopyard", "Femi Johnson", "2348030000207", [J("Vegetable fried rice", 2300), J("Zobo", 1000)], 500, "delivered", 4 * H, { hall: "Angola Hall", note: "Spot: Room 105" }),
    order("SW-TOMI-R5S3VB", "tomi", "Zainab Musa", "2348030000208", [J("Cupcake box (6)", 9000)], 700, "delivered", 5 * H, { hall: "Moremi Hall", note: "Spot: Block A, Room 3" }),
    order("SW-FULL-C9X2JM", "fullbar", "David Okon", "2348030000209", [J("Fast charger", 14500)], 0, "delivered", 26 * H, { pickup: true }),
    order("SW-CHOP-L4V6QT", "chopyard", "Grace Udo", "2348030000210", [J("Jollof and chicken", 3000)], 500, "pending", 50 * M, { status: "pending", hall: "Fajuyi Hall" })
  ];
  // everybody has one name and one number, wherever they turn up: the end of the number is in PH, or it goes by the place in the lists P and Q
  var P = ["Tolu Adeyemi", "Chidera Okafor", "Samuel Kalu", "Funke Ola", "Ifeoluwa Ade", "Bisi Lawal", "Kunle Bello", "Ada Nwosu", "Zainab Musa", "Femi Johnson", "Grace Udo", "David Okon", "Halima Sani", "Emeka Obi", "Seun Akin", "Blessing Eze", "Tobi Alade", "Ruth Danjuma", "Yusuf Bala", "Kemi Oni", "Ngozi Eke", "Dayo Fash", "Simi Coker", "Ugo Nnamdi", "Lola Bakare", "Peace Etim"], Q = ["Nneka Ibe", "Wale Ojo", "Sade Balogun", "Uche Obi"];
  var PH = { "Chidera Okafor": 201, "Ifeoluwa Ade": 202, "Bisi Lawal": 203, "Kunle Bello": 204, "Tolu Adeyemi": 205, "Femi Johnson": 207, "Zainab Musa": 208, "David Okon": 209, "Grace Udo": 210, "Ngozi Eke": 211 };
  function tel(name) { var i = P.indexOf(name); if (i < 0 && Q.indexOf(name) < 0) Q.push(name); return "2348030000" + (PH[name] || (i > -1 ? 220 + i : 250 + Q.indexOf(name))); }
  // made-up history: a month of finished orders, so Analytics has something to show
  (function () {
    var x = 7, r = function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    var HL = ["Moremi Hall", "Awolowo Hall", "Fajuyi Hall", "Moremi Hall", "Mozambique Hall", "Angola Hall", "Awolowo Hall"], HR = [9, 11, 12, 12, 13, 13, 14, 15, 17, 18, 18, 19, 20];
    var M2 = { seller1: [["Fried rice and turkey", 3000], ["Jollof rice and chicken", 2500], ["Bottled water", 200]], chopyard: [["Jollof and chicken", 3000], ["Vegetable fried rice", 2300], ["Chicken shawarma", 3000], ["Zobo", 1000]], tomi: [["Cupcake box (6)", 9000], ["Chocolate slice", 2800], ["Brownies (6)", 4500]], sole: [["White canvas", 14000], ["Brown house slides", 7500]], wura: [["Camel T-shirt", 6000], ["Yellow wrap dress", 15000]], fullbar: [["Strong USB cable", 4000], ["Fast charger", 14500]] };
    var SD = ["chopyard", "seller1", "chopyard", "fullbar", "tomi", "wura", "chopyard", "sole", "tomi"], day0 = Math.floor((now + H) / D) * D - H, n = 0;
    for (var d = 29; d >= 0; d--) {
      var k = 3 + Math.floor(r() * 4) + (d < 14 ? 1 : 0);
      for (var i = 0; i < k; i++) {
        var t = day0 - d * D + HR[Math.floor(r() * HR.length)] * H + Math.floor(r() * 59) * M; if (t > now - 6 * H) continue;
        var sid = SD[Math.floor(r() * SD.length)], pool = d > 6 ? 19 : P.length, bi = Math.floor(Math.pow(r(), 1.7) * pool), m = M2[sid][Math.floor(r() * M2[sid].length)], q = m[1] === 200 ? 4 : r() > .8 && m[1] < 5000 ? 2 : 1, fee = { seller1: 300, tomi: 700 }[sid] || 500, pick = sid === "wura" || sid === "fullbar", hall = HL[(bi + (r() > .8 ? 1 : 0)) % HL.length];
        orders.push(order("SW-DEMO-" + ("00000" + (++n * 7919 % 1000000).toString(36).toUpperCase()).slice(-6), sid, P[bi], tel(P[bi]), [J(m[0], m[1], q)], pick ? 0 : fee, "delivered", now - t, pick ? { pickup: true } : { hall: hall }));
      }
    }
  })();
  orders.forEach(function (o) { o.acct = o.phone; });
  // bookings at the salons: day 0 is today, hour in Lagos
  var bday = Math.floor((now + H) / D) * D - H;
  function book(id, buyer, phone, what, mins, price, d, h, stage, madeAgo, o) { return Object.assign({ id: id, ref: "SF-" + id.toUpperCase(), sid: "irun", shop: "Irun by Zee", buyer: buyer, phone: phone, what: what, mins: mins, at: iso(bday + d * D + h * H), home: false, addr: "", price: price, fee: 0, stage: stage, createdAt: iso(now - madeAgo) }, o || {}); }
  var bookings = [
    book("b7k2q9", "Amaka Eze", "2348030000206", "Cornrow ponytail", 150, 9000, 1, 9, "booked", 2 * H),
    book("c4m8t1", "Ruth Danjuma", "2348030000237", "Wash and treatment", 60, 6000, 1, 17, "booked", 6 * H, { home: true, addr: "Moremi Hall, Block B, Room 7", fee: 1500 }),
    book("d9x3w6", "Halima Sani", "2348030000232", "Knotless braids", 300, 22000, 3, 13, "booked", 20 * H),
    book("e2v5n8", "Funke Ola", "2348030000223", "Colour twists", 240, 20000, -2, 12, "done", 3 * D)
  ];
  // who deleted their account: how long ago, how often. The owner of a shop that says "Owner left" is one of them
  var LEFT = [["Peace Etim", 95 * M, 3], ["Ugo Nnamdi", 9 * D, 1]], BACK = { "Lola Bakare": 4, "Simi Coker": 1 };
  function left() {
    return LEFT.map(function (x) { return { phone: tel(x[0]), at: now - x[1], times: x[2] }; }).concat(sellers.filter(function (s) { return s.leftAt; }).map(function (s) { return { phone: s.ownerPhone, at: s.leftAt, times: 1 }; }));
  }
  // everyone who joined, with or without an order
  function joined() {
    var m = {}, out = [];
    orders.forEach(function (o) { var t = Date.parse(o.createdAt); if (!m[o.phone]) out.push(m[o.phone] = { phone: o.phone, name: o.buyer, hall: o.hall, sid: "", at: t }); m[o.phone].at = Math.min(m[o.phone].at, t); if (!m[o.phone].hall) m[o.phone].hall = o.hall; });
    P.concat(Q).forEach(function (name, i) { // the others joined and have not ordered: the first three of Q this week, the rest before
      var p = tel(name), q = i - P.length, w = [["Moremi Hall", 25 * M], ["Awolowo Hall", 5 * H], ["Off campus", 30 * H]][q] || [["Fajuyi Hall", "Moremi Hall", "Angola Hall", "Off campus", "Awolowo Hall"][i % 5], (8 + i * 7 % 19) * D + i * 37 * M];
      if (!m[p]) out.push({ phone: p, name: name, hall: w[0], sid: "", at: now - w[1] });
    });
    var tr = tried(); if (tr && tr.name && !m[tr.phone]) out.push({ phone: tr.phone, name: tr.name, hall: "", sid: "", at: tr.L[0].at });
    out = out.filter(function (b) { return !LEFT.some(function (x) { return x[0] === b.name; }); });
    out.forEach(function (b) { if (BACK[b.name]) b.back = BACK[b.name]; });
    sellers.forEach(function (s) { if (!s.own && !s.leftAt && s.ownerPhone) out.push({ phone: s.ownerPhone, name: s.contactName, hall: "", sid: s.sellerId, at: Date.parse(s.createdAt) - 30 * M }); });
    return out.sort(function (a, b) { return b.at - a.at; });
  }
  var reports = [
    { id: "a1b2c3d4e5f6", kind: "report", title: "Order never came", shop: "Fullbar Gadgets", sid: "fullbar", detail: "I paid for a charger. Nobody answers me any more.", phone: tel("Ngozi Eke"), at: iso(now - 55 * M) },
    { id: "b7c8d9e0f1a2", kind: "report", title: "Rude reply", shop: "Chop Yard", sid: "chopyard", detail: "The seller shouted at me when I asked about my change.", phone: tel("Uche Obi"), at: iso(now - 2 * D) }
  ];
  // the last messages of the chats these came from: [who, minutes before the report, words, photo, the post it was about]
  var TALKS = {
    a1b2c3d4e5f6: [["visitor", 214, "Hello. Do you have a fast charger for Samsung?"], ["amara", 214, "Hello! Yes, we have one for \u20A614,500. It works with Samsung and iPhone."], ["amara", 214, "", "fullbar/fast-charger"], ["visitor", 209, "Ok. I will pay now"], ["visitor", 196, "I have paid"],
      ["owner", 188, "Seen, thank you. I'm bringing it to Moremi now."], ["visitor", 121, "I'm outside. Where are you?"], ["visitor", 84, "Are you still coming?"], ["visitor", 41, "Please answer me. I need it today"], ["visitor", 3, "If nobody answers I will report this"]],
    b7c8d9e0f1a2: [["visitor", 95, "Is this one still there?", "", { t: "Ten wings for \u20A61,000. Today only.", post: 1 }], ["amara", 95, "Yes, it is! Ten wings are \u20A61,000. Should we bring them to you?"], ["visitor", 90, "Yes please, to Fajuyi"], ["visitor", 61, "The rider says he has no change. It remains \u20A6500"],
      ["owner", 44, "Then come and take it yourself"], ["visitor", 42, "That is not nice. You said delivery"], ["owner", 40, "Is it because of 500 naira that you are disturbing me?"]]
  };
  reports.forEach(function (r) { if (TALKS[r.id]) r.talk = TALKS[r.id].length; });
  function talkOut(id) { var r = reports.filter(function (x) { return x.id === id; })[0]; if (!r || !TALKS[id]) return null; logIt("Read a reported chat", r.shop); return { talk: TALKS[id].map(function (m) { return Object.assign({ role: m[0], at: Date.parse(r.at) - m[1] * M, text: m[2], img: m[3] ? PIC + m[3] + ".webp" : "" }, m[4] && { live: m[4] }); }) }; }
  var states = { "r:b7c8d9e0f1a2": { state: "done", note: "Spoke to Kemi. She apologised and refunded the ₦500 change.", by: "Peter", at: now - 40 * H } };
  function mins(t) { return Math.round((now - t) / M); }
  function dur(m) { return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60 ? (m % 60) + " min" : "").trim(); }
  function stuckOf(o) {
    if (o.status !== "paid") return "";
    var p = Date.parse(o.paidAt), m = mins(p);
    if (o.stage === "paid" && m > 15) return "Paid " + dur(m) + " ago, not accepted";
    if (o.stage === "declined") return "Declined by the shop: the buyer needs a refund";
    if (o.stage !== "delivered" && m > 90) return (o.pickup ? "Not picked up " : "Not delivered ") + dur(m) + " after payment";
    return "";
  }
  function ordersOut() {
    return orders.map(function (o) {
      var x = JSON.parse(JSON.stringify(o)); x.stuck = stuckOf(o);
      var st = states["o:" + o.ref]; if (st && st.state === "done") x.handled = { note: st.note, by: st.by, at: iso(st.at) };
      return x;
    }).sort(function (a, b) { return Date.parse(b.createdAt) - Date.parse(a.createdAt); });
  }
  function summary(list) {
    var mid = new Date(); mid.setHours(0, 0, 0, 0); var s = { paidToday: 0, salesToday: 0, open: 0, attention: 0, notPaid: 0 };
    list.forEach(function (o) {
      if (o.status === "pending") { s.notPaid++; return; }
      if (Date.parse(o.paidAt) >= mid) { s.paidToday++; s.salesToday += o.total; }
      if (o.stage !== "delivered" && o.stage !== "declined") s.open++;
      if (o.stuck && !o.handled) s.attention++;
    });
    return s;
  }
  function problems() {
    var out = [];
    reports.forEach(function (r) { var st = states["r:" + r.id] || {}; out.push(Object.assign({}, r, { id: "r:" + r.id, state: st.state || "open", closeNote: st.note || "", by: st.by || "", closedAt: st.at ? iso(st.at) : "" })); });
    ordersOut().forEach(function (o) {
      var st = states["o:" + o.ref];
      if (!o.stuck && !st) return;
      out.push({ id: "o:" + o.ref, kind: o.stage === "declined" ? "refund" : "order", title: o.stuck || "Order problem", shop: o.shop, sid: o.sid, ref: o.ref, buyer: o.buyer, phone: o.phone, total: o.total,
        detail: o.items.map(function (i) { return (i.qty > 1 ? i.qty + " \u00D7 " : "") + i.name; }).join(", "), at: o.paidAt, state: st ? st.state : "open", closeNote: st ? st.note : "", by: st ? st.by : "", closedAt: st ? iso(st.at) : "" });
    });
    return out.sort(function (a, b) { return (a.state === "open" ? 0 : 1) - (b.state === "open" ? 0 : 1) || Date.parse(b.at) - Date.parse(a.at); });
  }
  var me = { id: "owner", role: "owner", name: "Peter", email: "", photo: "", twoStep: true };
  var team = { ownerTwoStep: true, ownerEmail: "founder@stafly.test", ownerEmailFromEnv: false, ownerName: "Peter", members: [
    { id: "m1", name: "Tunde Bakare", email: "tunde@example.test", role: "support", status: "active", twoStep: true, lastLoginAt: iso(now - 3 * H), createdAt: iso(now - 9 * D), canManage: true },
    { id: "m2", name: "Ada Obi", email: "ada@example.test", role: "viewer", status: "invited", twoStep: false, lastLoginAt: "", createdAt: iso(now - 5 * H), inviteExpires: now + 43 * H, canManage: true } ] };
  var log = [
    [8 * M, "Signed in", "", "Peter", "owner", "Chrome on Android"], [40 * M, "Approved", "Fullbar Gadgets", "Tunde Bakare", "support", "Chrome on Windows"],
    [2.5 * H, "Took a post down", "Chop Yard", "Tunde Bakare", "support", "Chrome on Windows"], [3 * H, "Signed in", "", "Tunde Bakare", "support", "Chrome on Windows"], [5 * H, "Wrong password", "", "", "", "Chrome on Linux"],
    [26 * H, "Saved a note", "Chop Yard", "Peter", "owner", "Chrome on Android"], [28 * H, "Declined", "Kunle Gadgets", "Peter", "owner", "Chrome on Android"], [40 * H, "Closed a problem", "Rude reply", "Peter", "owner", "Chrome on Android"],
    [50 * H, "Paused", "Fresh Cuts Barbers", "Peter", "owner", "Safari on Mac"], [3 * D, "Added a team member", "Ada Obi", "Peter", "owner", "Chrome on Android"]
  ].map(function (x) { return { at: now - x[0], action: x[1], name: x[2], detail: "", by: x[3], role: x[4], device: x[5], ip: "" }; });
  var settings = { approvalMode: "manual", alertPhone: "" };
  var sessions = { sessions: [
    { id: "s1", uid: "owner", name: "Peter", role: "owner", device: "Chrome on Android", ip: "", createdAt: now - 8 * M, lastSeen: now, current: true, mine: true },
    { id: "s2", uid: "owner", name: "Peter", role: "owner", device: "Safari on Mac", ip: "", createdAt: now - 30 * H, lastSeen: now - 6 * H, current: false, mine: true },
    { id: "s3", uid: "m1", name: "Tunde Bakare", role: "support", device: "Chrome on Windows", ip: "", createdAt: now - 3 * H, lastSeen: now - 20 * M, current: false, mine: false } ], idleMinutes: 120, maxHours: 24 };
  function logIt(a, n) { log.unshift({ at: Date.now(), action: a, name: n || "", detail: "", by: "Peter", role: "owner", device: "This device", ip: "" }); }

  // ---- the posts: what stands on the Search test link, with a few that somebody has to look at
  var POSTS = [], STOPS = [], rules = { words: ["free money"], wordsOk: [] }, LIM = {};
  Object.keys(RULES).forEach(function (k) { rules[k] = RULES[k][0]; LIM[k] = RULES[k]; });
  function views(n, k) { return n * (5 + k.length % 4) + k.charCodeAt(k.length - 1) % 9; } // the same as on the test link
  function addPost(m, live, p) { // p: [minutes ago, photos, likes, words, comments [who, minutes ago, words, answers [minutes ago, words, who], likes], name]
    var id = m.id + "-" + (p[5] || p[1][0]), at = now - p[0] * M, v = views(p[2], id), said = [], n = 0;
    (p[4] || []).forEach(function (c) {
      var c1 = "c" + ++n; said.push({ c: c1, to: "", w: c[0], phone: tel(c[0]), t: c[2], at: now - c[1] * M, likes: c[4] || 0, st: "", reports: [], check: false });
      (c[3] || []).forEach(function (a) { said.push(Object.assign({ c: "c" + ++n, to: c1, w: a[2] || m.name, t: a[1], at: now - a[0] * M, likes: 0, st: "", reports: [], check: false }, a[2] && { phone: tel(a[2]) })); });
    });
    var x = { sid: m.id, shop: m.name, id: id, kind: live ? "live" : "post", text: p[3], at: at, till: at + (live ? rules.liveHours * H : rules.postDays * D), photos: p[1].map(function (f) { return PIC + m.id + "/" + f + ".webp"; }), likes: p[2], said: said, seen: v, opened: Math.round(v * .24), asked: Math.round(v * .05), ordered: Math.round(v * .018), st: "", reports: [], check: false };
    POSTS.push(x); return x;
  }
  MADE.forEach(function (m) { m.live.forEach(function (p) { addPost(m, 1, p); }); m.posts.forEach(function (p) { addPost(m, 0, p); }); });
  function by(r) { return Object.assign({ why: r[0], note: r[1], at: now - r[2] * M }, r[3] ? { phone: tel(r[3]) } : { guest: 1 }); } // [why, what they said, minutes ago, who; nobody = not signed in]
  function rep(x, l) { x.reports = l.map(by); x.check = true; return x; } // newest first
  function madeBy(id) { return MADE.filter(function (m) { return m.id === id; })[0]; }
  function postOf(sid, id) { return POSTS.filter(function (x) { return x.sid === sid && x.id === id; })[0]; }
  (function () {
    // three different people reported it: hidden until somebody has looked
    var x = rep(addPost(madeBy("fullbar"), 0, [330, ["power-bank"], 3, "Power banks for \u20A62,000. Pay me first, I bring it tomorrow.", [["Yusuf Bala", 260, "I paid. When are you coming?"]], "cheap"]), [["scam", "He does not answer any more.", 14, "Yusuf Bala"], ["scam", "I paid yesterday. Nobody came.", 38, "Ifeoluwa Ade"], ["wrong", "In the shop it is \u20A618,000.", 95, "Kunle Bello"]]); x.st = "wait"; x.ordered = 0;
    // one report: everybody still sees it
    rep(postOf("sole", "sole-match-day"), [["wrong", "They asked me for \u20A630,000 in the shop.", 52, "Tobi Alade"], ["spam", "", 130]]);
    // taken down by the team, and its shop asks for a second look
    x = addPost(madeBy("chopyard"), 0, [2.3 * 1440, ["wings"], 9, "Ten wings for \u20A61,000. Today only.", []]); x.reports = [by(["wrong", "It was \u20A66,000 when I came.", 180, "Tobi Alade"])];
    x.st = "down"; x.why = "Wrong price or item"; x.by = "Tunde Bakare"; x.when = now - 2.5 * H; x.ask = { t: "It was only on Thursday, from 12 to 2. I forgot to write the time. Please look again.", at: now - 70 * M, no: 0 }; x.check = true;
    // taken down, nothing more to do
    x = addPost(madeBy("wura"), 0, [6.2 * 1440, ["mint-chain-bag"], 4, "The real big brand, \u20A69,000. Nobody can tell.", [], "brand"]); x.st = "down"; x.why = "Scam or fake"; x.by = "Owner"; x.when = now - 5.6 * D; x.reports = [by(["scam", "", 5.8 * 1440, "Bisi Lawal"])];
  })();

  // ---- Support: what people wrote from the page Help. A message: [who of the team, or "" = theirs, minutes ago, words, the order it is about, how far that was]. back = what they say after our first answer
  function hid(kind, n) { return kind + ("00000000000000000000000" + n).slice(-24); }
  var HELPS = [
    { who: hid("p", 1), phone: tel("Chidera Okafor"), back: "Thank you. I will wait.", L: [["", 12, "Hello. I paid for my food but Chop Yard has not accepted it.", "SW-CHOP-Q7R2KD", "Paid"], ["", 11, "I have a class at 2. Can you help me?"]] },
    { who: hid("g", 2), back: "Ok. Let me try it again.", L: [["", 38, "The code is not coming to my WhatsApp. I have tried it two times."]] },
    { who: hid("p", 3), phone: tel("Bisi Lawal"), n: 1, L: [["", 55, "The shop declined my order. When do I get my money back?", "SW-CHOP-B3C9LP", "Declined"], ["Tunde Bakare", 41, "Sorry about that, Bisi. We have asked Chop Yard to send it back. I will write here when it is done."]] },
    { who: hid("p", 4), phone: SH.chopyard.ownerPhone, sell: 1, done: 1, L: [["", 2 * 1440 + 30, "How do I change my bank account?"], ["Peter", 2 * 1440 + 12, "Open Menu, then Settings, then Bank account. We send a code to your WhatsApp, so nobody else can change it."], ["", 2 * 1440 + 3, "It works. Thank you!"]] }
  ];
  HELPS.forEach(function (c) { c.L = c.L.map(function (m) { var at = now - m[1] * M, r = { id: (m[0] ? "s" : "m") + at.toString(36), t: m[2], at: at }; if (m[0]) r.by = m[0]; else r.me = 1; if (m[3]) r.o = { ref: m[3], shop: "Chop Yard", total: orders.filter(function (o) { return o.ref === m[3]; })[0].total, say: m[4], is: "theirs" }; return r; }); });
  // Whatever was written on the Search test link on this same phone stands here too, and our answer goes back there (search/src/help/made-up-stafly.js)
  var TRY = "stafly_try_help";
  function read(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function tried() {
    var c = read(TRY); if (!c || !(c.L || []).length) return null;
    c = { who: hid(c.name ? "p" : "g", 9), phone: c.name ? "2348030000299" : undefined, name: c.name, sell: c.as === "sell" ? 1 : undefined, n: c.n || 0, done: c.done ? 1 : 0, L: c.L };
    c.L.forEach(function (m) { // the order they ask about is on this phone as well
      if (!m.o) return; var x = (read("stafly_orders") || []).filter(function (y) { return y.ref === m.o.ref && SH[y.shop]; })[0], s = x && (Date.now() - x.at) / 1000, had = orders.filter(function (o) { return o.ref === m.o.ref; })[0];
      if (x && !had) { had = order(x.ref, x.shop, c.name || "Guest", c.phone || "", (x.items || []).map(function (i) { return J(i.name, i.price, i.qty); }), x.fee || 0, s < 25 ? "paid" : s < 70 ? "accepted" : s < 130 ? "on_the_way" : "delivered", now - x.at, { hall: x.hall || "" }); had.acct = had.phone; orders.push(had); }
      m.o.is = had ? c.name ? "theirs" : "unsure" : undefined;
    });
    return c;
  }
  function helps() { var t = tried(); return HELPS.concat(t || []); }
  function last(c) { return c.L[c.L.length - 1]; }
  function waits(c) { return last(c).me && !c.done ? 1 : undefined; }
  function helpOut(c) { return { who: c.who, phone: c.phone, sell: c.sell, waits: waits(c), talk: c.L }; }
  function helpsOut() { return { talks: helps().map(function (c) { var l = last(c); return { who: c.who, phone: c.phone, t: l.t.replace(/\s+/g, " ").slice(0, 120), me: l.me, at: l.at, n: c.n || 0, sell: c.sell, done: c.done || undefined, waits: waits(c) }; }).sort(newest) }; }
  function helpAct(who, what, b) {
    var c = helps().filter(function (x) { return x.who === who; })[0], own = c && HELPS.indexOf(c) > -1, id = b.at && "s" + Math.round(b.at).toString(36), t = read(TRY), re; if (!c) return null;
    if (what === "say") {
      if (!String(b.t || "").trim()) throw "Please write something first.";
      if (waits(c)) logIt("Answered in Support");
      if (!c.L.some(function (m) { return m.id === id; })) {
        re = c.L.some(function (m) { return m.id === b.re; }) ? b.re : undefined;
        c.L.push({ id: id, t: String(b.t).trim(), at: Date.now(), re: re, by: me.name }); c.n = (c.n || 0) + 1;
        if (!own) t.L.push({ id: id, t: String(b.t).trim(), at: Date.now(), re: re });
        if (c.back) { (function (w) { setTimeout(function () { var at = Date.now(); c.L.push({ id: "m" + at.toString(36), me: 1, t: w, at: at }); }, 6000); })(c.back); c.back = ""; }
      }
      c.done = 0;
    } else c.done = 1;
    if (!own) { t.n = c.n; t.u = 0; t.done = c.done; try { localStorage.setItem(TRY, JSON.stringify(t)); } catch (e) {} }
    return helpOut(c);
  }
  window.addEventListener("storage", function (e) { if (e.key === TRY) document.dispatchEvent(new Event("visibilitychange")); });

  function out(o, no) { var r = JSON.parse(JSON.stringify(o)); no.forEach(function (k) { delete r[k]; }); return r; }
  function postOut(x) { var r = out(x, ["said"]); r.comments = x.said.length; return r; }
  function newest(a, b) { return b.at - a.at; }
  function postsOut() {
    var shown = POSTS.filter(function (x) { return SH[x.sid] && SH[x.sid].status === "live" && x.till > Date.now(); }), cs = [];
    shown.forEach(function (x) { x.said.forEach(function (c) { if (c.reports.length || c.st) { var r = out(c, ["likes", "to"]); r.sid = x.sid; r.shop = x.shop; r.id = x.id; r.post = x.text; cs.push(r); } }); });
    STOPS = STOPS.filter(function (s) { return s.till > Date.now(); });
    return { posts: shown.map(postOut).sort(newest), comments: cs.sort(newest), stops: STOPS, rules: rules, limits: LIM, reasons: REASONS };
  }
  function stopShop(sid, days, why, by) { STOPS = STOPS.filter(function (s) { return s.sid !== sid; }); if (days) STOPS.push({ sid: sid, shop: SH[sid].businessName, till: Date.now() + days * D, why: why, by: by }); }
  function decide(b) {
    var x = postOf(b.sid, b.id), c = x && b.c ? x.said.filter(function (y) { return y.c === b.c; })[0] : null, y = c || x, was;
    if (!x || (b.c && !c)) throw b.c ? "That comment is gone." : "That post is gone.";
    if (c && b.do === "down") { x.said = x.said.filter(function (z) { return z !== c && z.to !== c.c; }); logIt("Removed a comment", x.shop); return { ok: true }; }
    if (b.do === "down" && !String(b.why || "").trim()) throw "Say why, so the shop knows.";
    if (b.do === "no") { x.ask.no = 1; x.check = false; logIt("Looked again, a post stays down", x.shop); return { ok: true }; }
    was = y.st; y.st = b.do === "keep" ? "kept" : "down"; y.why = b.do === "keep" ? "" : b.why; y.by = "Owner"; y.when = Date.now(); y.check = false; delete y.ask;
    logIt(c ? "Kept a comment" : b.do === "down" ? "Took a post down" : was === "down" ? "Put a post back" : "Kept a post", x.shop);
    if (b.do === "down" && POSTS.filter(function (z) { return z.sid === x.sid && z.st === "down" && z.when > Date.now() - rules.downDays * D; }).length >= rules.downs) { stopShop(x.sid, rules.stopDays, rules.downs + " posts were taken down", ""); }
    return { ok: true };
  }
  function setRules(b) {
    Object.keys(b).forEach(function (k) {
      if (LIM[k]) rules[k] = Math.min(LIM[k][2], Math.max(LIM[k][1], Math.round(+b[k])));
      else if (k === "words" || k === "wordsOk") { var o = []; b[k].forEach(function (w) { w = String(w).trim().toLowerCase().slice(0, 40); if (w.length > 1 && o.indexOf(w) < 0) o.push(w); }); rules[k] = o; }
    });
    logIt("Changed the rules for posts"); return { ok: true, rules: rules };
  }

  function get(p) {
    if (p === "/api/admin/console") return { settings: settings, sellers: sellers };
    if (p === "/api/admin/orders") { var l = ordersOut(); return { orders: l, bookings: bookings, days: 30, summary: summary(l) }; }
    if (p === "/api/admin/buyers") { var j = joined(); return { total: j.length, buyers: j, left: left() }; }
    if (p.indexOf("/api/admin/shop/") === 0) { var id = decodeURIComponent(p.slice(16)), q = INFO[id], h = SH[id]; return q && h ? { sid: id, about: h.tagline || "", area: h.area, spot: h.spot, pin: q.pin, pickAt: "", hours: q.hours, open: h.status !== "paused", delivery: q.delivery, count: q.items.length, cats: q.cats || [], items: q.items } : null; }
    if (p === "/api/admin/posts") return postsOut();
    if (p.indexOf("/api/admin/posts/") === 0) { var a = p.slice(17).split("/").map(decodeURIComponent), x = postOf(a[0], a[1]); return x ? { post: postOut(x), comments: x.said.slice().sort(function (c, d) { return c.at - d.at; }) } : null; }
    if (p === "/api/admin/problems") return { problems: problems() };
    if (/^\/api\/admin\/problems\/.+\/talk$/.test(p)) return talkOut(decodeURIComponent(p.split("/")[4]).replace(/^r:/, ""));
    if (p === "/api/admin/help") return helpsOut();
    if (p.indexOf("/api/admin/help/") === 0) { var hc = helps().filter(function (c) { return c.who === p.slice(16); })[0]; return hc ? helpOut(hc) : null; }
    if (p === "/api/admin/me") return me;
    if (p === "/api/admin/team") return team;
    if (p === "/api/admin/requests") return { requests: [] };
    if (p === "/api/admin/sessions") return sessions;
    if (p === "/api/admin/security") return { twoStep: true, twoStepForcedOff: false, passwordSet: true, passwordInApp: true, keyLinks: false, log: log };
    if (p === "/api/admin/log") return { log: log };
    if (p === "/api/admin/login-media") return { media: [], max: 6 };
    return null;
  }
  function act(p, b) {
    b = b || {};
    if (p === "/api/admin/problems/state") { if (b.state === "done") { if (!String(b.note || "").trim()) throw "Write what was done, so the team knows."; states[b.id] = { state: "done", note: b.note, by: "Peter", at: Date.now() }; logIt("Closed a problem"); } else { delete states[b.id]; logIt("Opened a problem again"); } return { ok: true }; }
    if (p === "/api/admin/approval") { var s = SH[b.sellerId], yes = b.decision === "approve"; s.approval = yes ? "approved" : b.decision === "decline" ? "declined" : "revoked"; s.status = yes ? "live" : s.approval; s.search = yes; s.why = yes ? "" : b.why || ""; if (yes) s.approvedAt = iso(Date.now()); logIt(yes ? "Approved" : b.decision === "decline" ? "Declined" : "Took off Stafly", s.businessName); return { ok: true }; }
    if (p.indexOf("/api/admin/help/") === 0) return helpAct(p.split("/")[4], p.split("/")[5], b);
    if (p === "/api/admin/posts/decide") return decide(b);
    if (p === "/api/admin/posts/stop") { stopShop(b.sid, b.days, b.why, "Owner"); logIt(b.days ? "Stopped a shop from posting for " + b.days + " day" + (b.days === 1 ? "" : "s") : "Let a shop post again", SH[b.sid].businessName); return { ok: true }; }
    if (p === "/api/admin/posts/rules") return setRules(b);
    if (p === "/api/admin/note") { SH[b.sellerId].note = b.note; logIt("Saved a note", SH[b.sellerId].businessName); return { ok: true }; }
    if (p === "/api/admin/suspend-seller") { var x = SH[b.sellerId]; x.status = b.suspended ? "paused" : x.leftAt ? "left" : "live"; x.search = !b.suspended && !x.leftAt; logIt(b.suspended ? "Paused" : "Opened again", x.businessName); return { ok: true }; }
    if (p === "/api/admin/delete-seller") { sellers = sellers.filter(function (s) { return s.sellerId !== b.sellerId; }); logIt("Deleted a shop"); return { ok: true }; }
    if (p === "/api/admin/connect-seller-whatsapp") { var w = SH[b.sellerId]; w.whatsapp = true; w.phoneNumberId = b.phoneNumberId; if (b.ownerPhoneNumber) w.ownerPhone = b.ownerPhoneNumber; return { ok: true }; }
    if (p === "/api/admin/settings") { Object.keys(b).forEach(function (k) { settings[k] = b[k]; }); return { ok: true, settings: settings }; }
    if (p === "/api/admin/me") { if (b.removePhoto) me.photo = ""; if (b.photo) me.photo = b.photo; if (b.name != null) me.name = b.name; return me; }
    if (p === "/api/admin/team") { var id = "m" + Date.now(); team.members.push({ id: id, name: b.name, email: b.email, role: b.role || "support", status: "invited", twoStep: false, lastLoginAt: "", createdAt: iso(Date.now()), inviteExpires: Date.now() + 48 * H, canManage: true }); return { ok: true, inviteUrl: location.origin + "/admin/invite/made-up-test-link" }; }
    if (p === "/api/admin/team/update") { team.members.forEach(function (m) { if (m.id === b.id) { if (b.role) m.role = b.role; if (b.status) m.status = b.status; } }); return { ok: true }; }
    if (p === "/api/admin/team/remove") { team.members = team.members.filter(function (m) { return m.id !== b.id; }); return { ok: true }; }
    if (p === "/api/admin/team/reset") return { ok: true, inviteUrl: location.origin + "/admin/invite/made-up-test-link" };
    if (p === "/api/admin/sessions/end") { sessions.sessions = sessions.sessions.filter(function (s) { return s.id !== b.id; }); return { ok: true }; }
    if (p === "/api/admin/owner-email") { team.ownerEmail = b.email; return { ok: true }; }
    throw "This test page doesn\u2019t do that one. The real admin will.";
  }
  var real = window.fetch.bind(window);
  window.fetch = function (u, o) {
    var path = String(typeof u === "string" ? u : u.url).replace(/^https?:\/\/[^/]+/, "").split("?")[0];
    if (path.indexOf("/api/") !== 0) return real(u, o);
    var method = (o && o.method || "GET").toUpperCase(), body = null, status = 200, out;
    try { body = o && typeof o.body === "string" ? JSON.parse(o.body) : null; } catch (e) {}
    try { out = method === "GET" ? get(path) : act(path, body); if (out == null) { status = 404; out = { error: /\/talk$/.test(path) ? "These messages are gone." : /\/help\//.test(path) ? "This conversation is gone." : "Not found" }; } }
    catch (e) { status = 400; out = { error: String(e) }; }
    return new Promise(function (res) { setTimeout(function () { res(new Response(JSON.stringify(out), { status: status, headers: { "Content-Type": "application/json" } })); }, 120); });
  };
})();
