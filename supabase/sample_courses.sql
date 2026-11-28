-- OPTIONAL. Loads a SAMPLE programme structure so the Programme & Syllabus page is not empty.
-- These subject names are PLACEHOLDERS, not the official OUTR syllabus.
-- Edit/replace them from the Admin page (Programme subjects) once you have the approved syllabus.
-- Run AFTER phase4_migration.sql. Run only once (running again would add duplicates).
insert into public.courses (semester, code, title, kind, credits, sort_order) values
 (1,'MCA101','Programming and Problem Solving','Theory',4,1),
 (1,'MCA102','Data Structures','Theory',4,2),
 (1,'MCA103','Computer Organisation and Architecture','Theory',4,3),
 (1,'MCA104','Discrete Mathematics','Theory',3,4),
 (1,'MCA105','Data Structures Lab','Practical',2,5),
 (1,'MCA106','Programming Lab','Practical',2,6),
 (2,'MCA201','Database Management Systems','Theory',4,1),
 (2,'MCA202','Operating Systems','Theory',4,2),
 (2,'MCA203','Object Oriented Programming','Theory',4,3),
 (2,'MCA204','Computer Networks','Theory',3,4),
 (2,'MCA205','DBMS Lab','Practical',2,5),
 (2,'MCA206','Web Technology Lab','Practical',2,6),
 (3,'MCA301','Software Engineering','Theory',4,1),
 (3,'MCA302','Design and Analysis of Algorithms','Theory',4,2),
 (3,'MCA303','Elective I','Elective',3,3),
 (3,'MCA304','Elective II','Elective',3,4),
 (3,'MCA305','Mini Project','Project',4,5),
 (4,'MCA401','Elective III','Elective',3,1),
 (4,'MCA402','Seminar','Project',2,2),
 (4,'MCA403','Major Project and Viva','Project',16,3);
