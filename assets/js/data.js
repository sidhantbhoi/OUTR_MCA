/* ==========================================================
   DATA - edit content here, NOT inside the HTML.
   Later this will come from the Supabase database instead.
   ========================================================== */

/* Notices: shown on Notice Board AND in the rolling news ticker */
const NOTICES = [
  { day:"26", month:"NOV", type:"Exam",      title:"Examination schedule and academic updates for MCA students.", isNew:true },
  { day:"24", month:"NOV", type:"Notice",    title:"Important department announcements for students.",           isNew:true },
  { day:"22", month:"NOV", type:"Academic",  title:"Academic resources and course information.",                 isNew:false },
  { day:"20", month:"NOV", type:"Events",    title:"Technical activities and student participation.",            isNew:false },
  { day:"18", month:"NOV", type:"Placement", title:"Career development and placement preparation information.",  isNew:false },
  { day:"15", month:"NOV", type:"Exam",      title:"Refer to the university portal for examination updates.",    isNew:false }
];

/* Hero slider text: [tag, white line, coloured line, description] */
const SLIDES = [
  ["SCHOOL OF COMPUTER SCIENCES","DEPARTMENT OF","MASTER OF COMPUTER APPLICATIONS","Welcome to the MCA Department of Odisha University of Technology and Research, Bhubaneswar. Explore academic excellence, innovation and technological learning."],
  ["LEARN · BUILD · GROW","SCHOOL OF","COMPUTER SCIENCE","Develop technical knowledge, professional skills and innovative thinking through computer applications."],
  ["INNOVATION & RESEARCH","RESEARCH AND","BUILDING SOFTWARE PRODUCTS","Explore programming, software development, research and emerging technologies."]
];

/* Site search index: one entry per page */
const SITE_PAGES = [
  { title:"Home",           url:"index.html",      keys:"home welcome mca department outr" },
  { title:"About Department",url:"about.html",     keys:"about department school computer sciences programme vision" },
  { title:"Faculty",        url:"faculty.html",    keys:"faculty hod professor teacher staff directory" },
  { title:"Academics",      url:"academics.html",  keys:"syllabus study resources question papers database data structures programming html" },
  { title:"Notices",        url:"notices.html",    keys:"notice board exam results events schedule" },
  { title:"Placements",     url:"placements.html", keys:"placement tcs infosys wipro accenture career recruitment" },
  { title:"Contact",        url:"contact.html",    keys:"contact address location phone email feedback" },
  { title:"Programme & Syllabus", url:"programme.html", keys:"programme program syllabus semester subjects credits curriculum course mca scheme" },
  { title:"Downloads",      url:"downloads.html",  keys:"downloads syllabus question papers circulars forms study material pdf" },
  { title:"Events",         url:"events.html",     keys:"events seminar workshop fest technical activity upcoming" },
  { title:"Photo Gallery",  url:"gallery.html",    keys:"gallery photos pictures images campus lab" },
  { title:"Privacy Policy", url:"privacy.html",    keys:"privacy policy data terms cookies" },
  { title:"Forgot Password",url:"forgot-password.html", keys:"forgot reset password recover account" },
  { title:"Login / Register",url:"login.html",     keys:"login register account student password" }
];
