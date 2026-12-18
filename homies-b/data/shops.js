// HOMIES Portal — every barbershop in the network lives here.
// This list is only the STARTING data: the server copies it into the database on first start.
// After that, add and edit shops in the sales app (/sales/), not here.
// Each shop gets its own link:  <siteUrl>/<city>/<page>/  (e.g. /mumbai/grand-hair-dressers/)
//
// Source: Vipul's Saloon Stories sheet (20 shops). Addresses cleaned + pin codes added.
// Shops with `approx: "..."` have a map pin placed from an incomplete address —
// confirm on the next visit (drop a Google Maps pin) and replace lat/lng, then delete `approx`.
//
// Field guide
//   slug         internal id, lowercase-with-dashes. Never change it once shared.
//   page         optional: the last part of the link. Default = slug minus the city at the end
//   name         shop name (English)
//   nameLocal    name in the local script, shown on the painted signboard
//   script       which script nameLocal is in: hi (Hindi/Marathi), gu, bn, ta, kn, te
//   city, area   used for map grouping + the address line
//   lat, lng     right-click the shop in Google Maps → copy the two numbers
//   approx       set when the pin is a best guess (directions then search by name + address)
//   palette      signboard colours: wall, board, ink
//   photos       [{ src, caption }] — shopfront first. Files go in /photos/<slug>/
//   barber       { name, since, photo, knownFor: [..], quote, quoteEn }
//   knownFor     one line on what the shop is famous for
//   chairs       number of chairs
//   services     [{ name, price }]  price in ₹ (number) or text like "from 150"
//   hours        mon..sun → ["10:00","21:00"] | null (closed) | [["09:00","13:00"],["16:00","21:00"]]
//   phone        main number, tap-to-call
//   phone2       optional second number
//   contactName  if the number belongs to someone other than the owner
//   whatsapp     digits only with 91 in front (blank = same as phone)

window.HOMIES_SHOPS = [
  // ---------------- Mumbai ----------------
  {
    slug: "grand-hair-dresser-fort-mumbai",
    name: "Grand Hair Dresser", nameLocal: "ग्रँड हेअर ड्रेसर", script: "hi",
    city: "Mumbai", area: "Kala Ghoda, Fort",
    address: "Bhagyodaya Building, 79 Nagindas Master Road, Kala Ghoda, Fort, Mumbai, Maharashtra 400001",
    lat: 18.92963, lng: 72.83236,
    palette: { wall: "#1f7a8c", board: "#f6c445", ink: "#1b1b1b" },
    barber: { name: "Mayank More" },
    phone: "+91 98922 28699"
  },

  // DEMO PAGE for pitching: real details of Grand Hair Dressers from its public Google Maps listing,
  // with OUR demo phone number. It replaces the real Grand entry on the map (demoOf).
  // Delete this whole block to go back to the real shop.
  {
    slug: "grand-hair-dressers-demo", page: "grand-hair-dressers", demo: true, demoOf: "grand-hair-dresser-fort-mumbai",
    name: "Grand Hair Dressers", nameLocal: "ग्रँड हेयर ड्रेसर्स", script: "hi",
    city: "Mumbai", area: "Kala Ghoda, Fort",
    address: "Baghyoday Building, 79 Nagindas Master Road, Kala Ghoda, Fort, Mumbai, Maharashtra 400001",
    landmark: "Around the corner from the Bombay Stock Exchange",
    plusCode: "WRHJ+VW Mumbai",
    lat: 18.9296335, lng: 72.8323648,
    placeId: "ChIJn0ZuFcPR5zsRAXXo6h58coI",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Grand+Hair+Dressers+Kala+Ghoda+Mumbai&query_place_id=ChIJn0ZuFcPR5zsRAXXo6h58coI",
    palette: { wall: "#1f7a8c", board: "#f6c445", ink: "#1b1b1b" },
    tagline: "Fort ka apna naai. Sharp fades, hair designs and a proper champi.",
    knownFor: "Careful ₹150 haircuts, freestyle hair designs, and a head massage to finish.",
    barber: { name: "Mayank More", knownFor: ["Fades", "Hair designs", "Beard line-up", "Head massage"] },
    rating: { stars: 4.2, count: 21, source: "Google" },
    reviews: [
      { name: "Kirk B.", when: "on Google", text: "An excellent haircut. Very carefully done. Would recommend. Top class service for Rs 150." },
      { name: "Harshad G.", when: "Local Guide on Google", text: "Great experience here. Did haircut, beard and head massage." }
    ],
    photos: [
      { src: "https://lh3.googleusercontent.com/gps-cs-s/ANWiy9R04jTW6u-kkmqLpyEh9S4RSLHUaoPEmonpwsm1jKYBqb1qtKQCAazYiGE8D9BlVeQP1Co8OaxFp1DM-qbJP08PbhRRvQsxzjIaMfWd5iZKfvd_Gg40aC80sknF9yKPQsH6ef1pJQ=w1400-h1050-k-no", caption: "The signboard on Nagindas Master Road" },
      { src: "https://lh3.googleusercontent.com/gps-cs-s/ANWiy9Qm_eGajnkSIDijabkYDT2o_5lgZa3odIAq-WlAMVwEFKhqzdkREIu5ox4RJ3njEAmxLJolMS7UbPJua-JDPFUuLyvf4pi6p7Y6KfLdHKm-4Zm_7gjMh_Q6ok6yHwXueDfRie4=w1400-h1050-k-no", caption: "Inside the shop" },
      { src: "https://lh3.googleusercontent.com/gps-cs-s/ANWiy9Q68jtCkiy8jZJfC71CRQPp6CMmHUcd6okat4cdbSYdnTitD9Y8vpGoTdYazUdie2CNT1PoAUMf0aW1Yz3voNIXhtG-uFKKy1ti49nKoWtFNGowLMaXHNEpiQO7oL01w_l3ptm3vg=w1400-h1050-k-no", caption: "Beard line-up" },
      { src: "https://lh3.googleusercontent.com/gps-cs-s/ANWiy9RhgM8kPD_UsChAjUyYLEFWCK2swQFQiGVQZ9Yr32F7qsW6xrNeTY6neI2Pj9k9A_q5u9Pb7l6V0VM429RzsT9DzvHDoM1DxRLB19MvBZwPR6mV_8xMKecNrTCSTaMtaaKAQarL=w1400-h1050-k-no", caption: "Freestyle hair design" },
      { src: "https://lh3.googleusercontent.com/gps-cs-s/ANWiy9Rn2C_qg_6r7L24_foMAgCj-o2nrHI2Po-7FFTjeULsOW3z4EqqJhorkB_bMWcgraWJPCf3s_BS90aGfg3YflQvSSJVCN0j4Up1TRsYq1QaG7J3lFMXWyR2Naei6__glQ46VmjO=w1400-h1050-k-no", caption: "Fresh cut, ready to go" },
      { src: "https://lh3.googleusercontent.com/gps-cs-s/ANWiy9QJquzGbHcTVN_iYb1F7k9AkIE21bJrjM8QfMx6181jyf-ZSnxvrKcorFAWi32wzEV5qc68vkhiMANKj7NlaLNtlvoX261UdXIa85d71ggQcDt6FcNbOj0p9kf4umHIXpY3EV__=w1400-h1050-k-no", caption: "Textured crop" },
      { src: "https://lh3.googleusercontent.com/gps-cs-s/ANWiy9RwVPykjrA7lf_KgdjqTt_hYqek0X36OMFq6DaL-l9cNw30SeuXwUz_WsMF4AYcoKXcZQxFZjHQinazFlC-bJe4NK2_qMDBGMu3xWe-UfQaDyjc0oAcHdA9MHcZ5Z_80I1Og0wCFg=w1400-h1050-k-no", caption: "Classic short back and sides" }
    ],
    photoCredit: "Photos: customers on Google Maps",
    services: [
      { name: "Haircut", price: 150 },
      { name: "Kids haircut", price: 100 },
      { name: "Beard trim / line-up", price: 80 },
      { name: "Clean shave", price: 70 },
      { name: "Haircut + beard", price: 220 },
      { name: "Hair design", price: "from 200" },
      { name: "Head massage (champi)", price: 100 },
      { name: "Hair colour", price: "from 300" }
    ],
    ratesNote: "Haircut ₹150 is what customers report on Google. Other rates are demo values until the shop confirms.",
    hours: { mon: null, tue: ["08:00", "20:00"], wed: ["08:00", "20:00"], thu: ["08:00", "20:00"], fri: ["08:00", "20:00"], sat: ["08:00", "20:00"], sun: ["08:00", "20:00"] },
    phone: "+91 91720 61630", whatsapp: "919172061630"
  },

  // ---------------- Delhi ----------------
  {
    slug: "hemant-hair-dresser-chandni-chowk",
    name: "Hemant Hair Dresser", nameLocal: "हेमंत हेयर ड्रेसर", script: "hi",
    city: "Delhi", area: "Paranthe Wali Gali, Chandni Chowk",
    address: "1158 Chhatta Madan Gopal, Paranthe Wali Gali, Chandni Chowk, Delhi 110006",
    lat: 28.65608, lng: 77.23048,
    palette: { wall: "#c8372d", board: "#fdf0d5", ink: "#1b1b1b" },
    barber: { name: "Hemant Bhai" },
    phone: "+91 82858 12915"
  },
  {
    slug: "subhash-hair-dresser-kinari-bazar",
    name: "Subhash Hair Dresser", nameLocal: "सुभाष हेयर ड्रेसर", script: "hi",
    city: "Delhi", area: "Kinari Bazar, Chandni Chowk",
    address: "2961 Katra Khushal Rai, Kinari Bazar, Chandni Chowk, Delhi 110006",
    lat: 28.65515, lng: 77.23185,
    palette: { wall: "#2b2d42", board: "#ef233c", ink: "#edf2f4" },
    barber: { name: "Subhash Bhai" },
    phone: "+91 98991 59653", contactName: "Nazim Ansari"
  },

  // ---------------- Jaipur ----------------
  {
    slug: "janta-hair-dresser-jaipur",
    name: "Janta Hair Dresser", nameLocal: "जनता हेयर ड्रेसर", script: "hi",
    city: "Jaipur", area: "Kishanpole",
    address: "Shop No. 2, Kishanpole, Jaipur, Rajasthan",
    approx: "Sheet says 'Kishan pur'. Pin placed at Kishanpole Bazar. Confirm exact location + pin code.",
    lat: 26.92061, lng: 75.81734,
    palette: { wall: "#e07a5f", board: "#3d405b", ink: "#f2cc8f" },
    barber: { name: "Sunil Solanki" },
    phone: "+91 63678 17789", phone2: "+91 96804 41395"
  },
  {
    slug: "kishore-hair-dresser-chaura-rasta",
    name: "Kishore Hair Dresser", nameLocal: "किशोर हेयर ड्रेसर", script: "hi",
    city: "Jaipur", area: "Chaura Rasta",
    address: "Shop No. 76, Aluda House (near HDFC Bank), Chaura Rasta, Jaipur, Rajasthan 302003",
    lat: 26.91988, lng: 75.82165,
    palette: { wall: "#e85d75", board: "#ffd166", ink: "#3a0ca3" },
    barber: { name: "Aditya Sharan" },
    phone: "+91 78776 14005"
  },
  {
    slug: "ratan-hair-dresser-chandpole",
    name: "Ratan Hair Dresser", nameLocal: "रतन हेयर ड्रेसर", script: "hi",
    city: "Jaipur", area: "Chandpole Bahar",
    address: "Chandpole Bahar, near Sanjay Circle, Jaipur, Rajasthan 302001",
    approx: "Pin placed just outside Chandpole Gate. Confirm exact spot.",
    lat: 26.92580, lng: 75.80830,
    palette: { wall: "#6a4c93", board: "#ffca3a", ink: "#1b1b1b" },
    barber: { name: "Buddhi Prakash" },
    phone: "+91 97998 20872"
  },

  // ---------------- Vadodara ----------------
  {
    slug: "samarth-hair-dresser-vadodara",
    name: "Samarth Hair Dresser", nameLocal: "સમર્થ હેર ડ્રેસર", script: "gu",
    city: "Vadodara", area: "Manisha Chowkdi, Old Padra Road",
    address: "Uday Society No. 2, behind Manisha Chowkdi, Old Padra Road, Vadodara, Gujarat 390015",
    approx: "Pin placed at Manisha Chowkdi. Confirm exact spot.",
    lat: 22.29500, lng: 73.16400,
    palette: { wall: "#2a9d8f", board: "#f1faee", ink: "#9d0208" },
    barber: { name: "Narendra Pawar" },
    phone: "+91 93289 64852"
  },
  {
    slug: "latest-hair-karelibaug",
    name: "Latest Hair", nameLocal: "લેટેસ્ટ હેર", script: "gu",
    city: "Vadodara", area: "Karelibaug",
    address: "GF-4, B.H. Complex, near Utkarsh Petrol Pump, Karelibaug, Vadodara, Gujarat 390018",
    approx: "Pin placed near Utkarsh Char Rasta. Confirm exact spot.",
    lat: 22.32370, lng: 73.20470,
    palette: { wall: "#264653", board: "#e9c46a", ink: "#264653" },
    barber: { name: "Tushar Borse" },
    phone: "+91 74878 51418"
  },

  // ---------------- Kolkata ----------------
  {
    slug: "national-hair-dresser-kolkata",
    name: "National Hair Dresser", nameLocal: "ন্যাশনাল হেয়ার ড্রেসার", script: "bn",
    city: "Kolkata", area: "Raja Ram Mohan Roy Sarani",
    address: "133C Raja Ram Mohan Roy Sarani (Amherst Street), Kolkata, West Bengal 700009",
    approx: "Pin placed on Amherst Street. Confirm exact spot.",
    lat: 22.58050, lng: 88.36960,
    palette: { wall: "#9d0208", board: "#fefae0", ink: "#1b1b1b" },
    barber: { name: "Debashish Das" },
    phone: "+91 93300 53586"
  },
  {
    slug: "inax-hair-dressing-saloon-kolkata",
    name: "Inax Hair Dressing Saloon", nameLocal: "ইনাক্স হেয়ার ড্রেসিং সেলুন", script: "bn",
    city: "Kolkata", area: "Wellington Square",
    address: "1A Raja Subodh Mallick Square (Wellington Square), Kolkata, West Bengal 700013",
    lat: 22.56520, lng: 88.35780,
    palette: { wall: "#f4a259", board: "#006d77", ink: "#fefae0" },
    barber: { name: "Sunil Thakur" },
    phone: "+91 90074 90322"
  },
  {
    slug: "british-hair-dressing-saloon-esplanade",
    name: "British Hair Dressing Saloon", nameLocal: "ব্রিটিশ হেয়ার ড্রেসিং সেলুন", script: "bn",
    city: "Kolkata", area: "New Market, Esplanade",
    address: "2 S.N. Banerjee Road, New Market Area, Esplanade, Taltala, Kolkata, West Bengal 700013",
    lat: 22.56390, lng: 88.35130,
    palette: { wall: "#14213d", board: "#fca311", ink: "#14213d" },
    barber: { name: "Md. Azam" },
    phone: "+91 81000 25022"
  },

  // ---------------- Coimbatore ----------------
  {
    slug: "new-manis-saloon-ramnagar",
    name: "New Mani's Saloon", nameLocal: "நியூ மணிஸ் சலூன்", script: "ta",
    city: "Coimbatore", area: "Ram Nagar",
    address: "No. 217, Nehru Street, Ram Nagar, Coimbatore, Tamil Nadu 641009",
    lat: 11.01180, lng: 76.96250,
    palette: { wall: "#d62828", board: "#fcbf49", ink: "#003049" },
    phone: "+91 89733 78180"
  },
  {
    slug: "ganesh-saloon-coimbatore",
    name: "Ganesh Saloon", nameLocal: "கணேஷ் சலூன்", script: "ta",
    city: "Coimbatore", area: "Coimbatore",
    address: "No. 188, RVN, Coimbatore, Tamil Nadu",
    approx: "Address in sheet is only '188, RVN'. Pin is at the city centre. Get the full address + pin code.",
    lat: 11.00400, lng: 76.96100,
    palette: { wall: "#ff7b00", board: "#fff3b0", ink: "#540b0e" },
    phone: "+91 99521 68873"
  },
  {
    slug: "new-sm-madras-beauty-center-rs-puram",
    name: "New S.M. Madras Beauty Center", nameLocal: "நியூ எஸ்.எம். மெட்ராஸ் பியூட்டி சென்டர்", script: "ta",
    city: "Coimbatore", area: "Sukrawar Pettai, R.S. Puram",
    address: "88 Lingappa Chetty Street, Sukrawar Pettai, R.S. Puram, Coimbatore, Tamil Nadu 641001",
    lat: 11.00020, lng: 76.95750,
    palette: { wall: "#3a5a40", board: "#dad7cd", ink: "#344e41" },
    barber: { name: "Selva Anna" },
    phone: "+91 99528 37674"
  },

  // ---------------- Bengaluru ----------------
  {
    slug: "sri-hari-hair-dressing-halasuru",
    name: "Sri Hari Hair Dressing", nameLocal: "ಶ್ರೀ ಹರಿ ಹೇರ್ ಡ್ರೆಸ್ಸಿಂಗ್", script: "kn",
    city: "Bengaluru", area: "Halasuru (Ulsoor)",
    address: "26, Swami Vivekananda Road, Halasuru, Bengaluru, Karnataka 560008",
    lat: 12.97650, lng: 77.62670,
    palette: { wall: "#ffb703", board: "#023047", ink: "#ffb703" },
    barber: { name: "Hari Narayana" },
    phone: "+91 96326 94977"
  },
  {
    slug: "mahesh-mens-beauty-parlour-chamarajpet",
    name: "Mahesh Men's Beauty Parlour", nameLocal: "ಮಹೇಶ್ ಮೆನ್ಸ್ ಬ್ಯೂಟಿ ಪಾರ್ಲರ್", script: "kn",
    city: "Bengaluru", area: "Chamarajpet",
    address: "90/22, 2nd Main Road, 11th Cross, near Mulukatamma Temple, Chamarajpet, Bengaluru, Karnataka 560018",
    approx: "Pin placed in Chamarajpet. Confirm exact spot.",
    lat: 12.95550, lng: 77.56600,
    palette: { wall: "#bc4749", board: "#f2e8cf", ink: "#386641" },
    barber: { name: "Mahesh" },
    phone: "+91 99865 74504"
  },

  // ---------------- Hyderabad ----------------
  {
    slug: "indian-hair-style-salon-masab-tank",
    name: "Indian Hair Style Salon", nameLocal: "ఇండియన్ హెయిర్ స్టైల్ సెలూన్", script: "te",
    city: "Hyderabad", area: "Veer Nagar, Masab Tank",
    address: "Sham Nagar Colony, Veer Nagar, Masab Tank, Hyderabad, Telangana 500004",
    lat: 17.40633, lng: 78.45688,
    palette: { wall: "#ff9933", board: "#ffffff", ink: "#138808" },
    barber: { name: "Ramesh Kadari" },
    phone: "+91 99489 70842"
  },
  {
    slug: "balus-mens-parlour-masab-tank",
    name: "Balu's Men's Parlour", nameLocal: "బాలూస్ మెన్స్ పార్లర్", script: "te",
    city: "Hyderabad", area: "Nehru Nagar, Masab Tank",
    address: "10-4-13/11/1, Nehru Nagar, Mahatma Gandhi Colony, Masab Tank, Hyderabad, Telangana 500028",
    approx: "Pin placed in Nehru Nagar, Masab Tank. Confirm exact spot.",
    lat: 17.40210, lng: 78.45130,
    palette: { wall: "#5f0f40", board: "#fb8b24", ink: "#1b1b1b" },
    barber: { name: "Bala" },
    phone: "+91 93948 86873"
  },
  {
    slug: "ashok-hair-dresser-charminar",
    name: "Ashok Hair Dresser", nameLocal: "అశోక్ హెయిర్ డ్రెస్సర్", script: "te",
    city: "Hyderabad", area: "Charminar Road",
    address: "Chowk, Charminar Road, Hyderabad, Telangana 500002",
    approx: "Sheet says 'Chowk musabali, Charminar Rd'. Pin placed on Charminar Road. Confirm exact spot.",
    lat: 17.36000, lng: 78.47400,
    palette: { wall: "#0077b6", board: "#caf0f8", ink: "#03045e" },
    phone: "+91 93987 42738"
  },
  {
    slug: "swathi-hair-saloon-jawaharnagar",
    name: "Swathi Hair Saloon", nameLocal: "స్వాతి హెయిర్ సెలూన్", script: "te",
    city: "Hyderabad", area: "Jawaharnagar",
    address: "SST-225, Jawaharnagar, Hyderabad, Telangana",
    approx: "Hyderabad has more than one Jawaharnagar. Pin is a guess. Get a Google Maps pin + pin code.",
    lat: 17.40860, lng: 78.49200,
    palette: { wall: "#e76f51", board: "#264653", ink: "#e9c46a" },
    barber: { name: "Mamindla Vamshi" },
    phone: "+91 83413 22869"
  }
];
