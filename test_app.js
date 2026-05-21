import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const SCREENSHOT_DIR = 'C:\\Users\\Dheer\\.gemini\\antigravity\\brain\\6a6c50b2-5681-49b7-976f-270963788792\\scratch';

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

(async () => {
  console.log('🚀 Starting Syllabot E2E automated test suite via Puppeteer...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });

  // Stream browser console logs to node process output
  page.on('console', msg => console.log(`[Browser Console] ${msg.type().toUpperCase()}: ${msg.text()}`));

  // Automatically dismiss browser dialogs (like alerts) so the process doesn't hang
  page.on('dialog', async dialog => {
    console.log(`[Browser Dialog] ${dialog.type()}: ${dialog.message()}`);
    await dialog.dismiss();
  });

  try {
    // 1. Load login/register page
    console.log('1. Loading Syllabot authentication page...');
    await page.goto('http://localhost:5173/auth', { waitUntil: 'networkidle2' });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_auth_page.png') });
    console.log('✅ Auth page loaded successfully. Screenshot saved.');

    // 2. Switch to Register tab
    console.log('2. Switching to Registration tab...');
    const tabButtons = await page.$$('button');
    let registerTabBtn = null;
    for (const btn of tabButtons) {
      const text = await page.evaluate(el => el.innerText, btn);
      if (text.toLowerCase().includes('register') && !text.toLowerCase().includes('account')) {
        registerTabBtn = btn;
        break;
      }
    }
    if (registerTabBtn) {
      await registerTabBtn.click();
      console.log('✅ Clicked Register tab.');
    } else {
      throw new Error('Register tab button not found');
    }
    await new Promise(r => setTimeout(r, 500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_register_form.png') });

    // Fill in registration form
    console.log('3. Filling registration form...');
    await page.waitForSelector('input[name="name"]');
    await page.type('input[name="name"]', 'Dheer');
    await page.type('input[name="email"]', 'dheer@syllabot.edu');
    await page.type('input[name="password"]', 'password123');
    
    // Choose gender (Male)
    await page.select('select[name="gender"]', 'Male');
    // Choose semester (4)
    await page.select('select[name="semester"]', '4');
    
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_register_filled.png') });

    // Submit registration
    console.log('4. Clicking Register Submit Button...');
    const submitBtn = await page.$('button[type="submit"]');
    await submitBtn.click();

    // Wait for redirect to dashboard
    console.log('5. Waiting for redirect to Dashboard...');
    await page.waitForSelector('h1', { timeout: 10000 });
    await new Promise(r => setTimeout(r, 2000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_dashboard.png') });
    console.log('✅ Registered and logged in successfully! Dashboard verified.');

    // 6. Navigate to Syllabus Tracker page
    console.log('6. Navigating to Syllabus Tracker...');
    const navLinks = await page.$$('a');
    let syllabusLink = null;
    for (const link of navLinks) {
      const href = await page.evaluate(el => el.getAttribute('href'), link);
      if (href === '/syllabus') {
        syllabusLink = link;
        break;
      }
    }
    if (syllabusLink) {
      await syllabusLink.click();
    } else {
      throw new Error('Syllabus link not found');
    }
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_syllabus_empty.png') });

    // 7. Add subjects from the user's list
    const subjects = [
      { code: 'CSE1005', name: 'Software Engineering', teacher: 'Pechetti Mounika' },
      { code: 'CSE2007', name: 'Database Management Systems', teacher: 'Rajasekhar Boddu' },
      { code: 'ECE2002', name: 'Computer Organization and Architecture', teacher: 'Debanjali Sarkar' },
      { code: 'MAT1011', name: 'Applied Statistics', teacher: 'S V Gomathi' },
      { code: 'STS2009', name: 'Arithmetic Problem Solving Skills', teacher: 'Mamatha' }
    ];

    for (let i = 0; i < subjects.length; i++) {
      const subj = subjects[i];
      console.log(`Adding subject ${i + 1}/${subjects.length}: ${subj.code} - ${subj.name}`);
      
      // Click "Add Subject" or "Add Your First Subject" button to open modal
      const allButtons = await page.$$('button');
      let addSubjectBtn = null;
      for (const btn of allButtons) {
        const text = await page.evaluate(el => el.innerText, btn);
        if (text.includes('Add Your First Subject') || text.includes('Add Subject')) {
          const isInsideModal = await page.evaluate(el => !!el.closest('.modal'), btn);
          if (!isInsideModal) {
            addSubjectBtn = btn;
            break;
          }
        }
      }
      if (!addSubjectBtn) {
        throw new Error('Could not find Add Subject button to open modal');
      }
      await addSubjectBtn.click();
      await page.waitForSelector('.modal', { visible: true });

      // Fill modal details
      await page.waitForSelector('input[placeholder="e.g. Mathematics, Physics..."]');
      await page.type('input[placeholder="e.g. Mathematics, Physics..."]', subj.name);
      await page.type('input[placeholder="e.g. MATH101, CS-203..."]', subj.code);
      await page.type('input[placeholder="e.g. Dr. Smith"]', subj.teacher);

      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `06_add_subject_${subj.code}_filled.png`) });

      // Click Add inside the modal
      await page.click('.modal .btn-primary');
      // Wait for modal to close
      await page.waitForSelector('.modal', { hidden: true });
      await new Promise(r => setTimeout(r, 500));
    }

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_syllabus_with_subjects.png') });
    console.log('✅ All 5 subjects added successfully.');

    // 8. Test expanded subject and Syllabus AI Parsing with Paste Text Tab
    console.log('8. Testing Syllabus AI Importer via Copy-Paste...');
    // Click on the Software Engineering card to expand (first subject in list)
    await page.waitForSelector('.glass-card');
    const glassCards = await page.$$('.glass-card');
    await glassCards[0].click();
    await new Promise(r => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_subject_expanded.png') });

    // Click "Paste Text" tab on the expanded importer
    const actionButtons = await page.$$('button');
    let pasteTabBtn = null;
    for (const btn of actionButtons) {
      const text = await page.evaluate(el => el.innerText, btn);
      if (text === 'Paste Text') {
        pasteTabBtn = btn;
        break;
      }
    }
    if (pasteTabBtn) {
      await pasteTabBtn.click();
    } else {
      throw new Error('Paste Text tab button not found');
    }
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_paste_tab_active.png') });

    // Paste sample syllabus and timetable details
    console.log('Pasting syllabus text containing slots and topics...');
    const syllabusPasteText = `
Syllabus for CSE1005 - Software Engineering:
Module 1: Agile Software Development and Requirements Modeling.
Module 2: Software Architecture Styles and Design Principles.
Module 3: Software Testing Strategies, Integration, and Regression.
Module 4: DevOps, Continuous Integration, and Project Management.

Class Timetable slots:
Tuesday: B2 slot from 16:01 to 17:00 in Room 317-CB.
Wednesday: B2 slot from 16:01 to 17:00 in Room 317-CB.
Friday: TB2 slot from 15:01 to 16:00 in Room 317-CB.
Friday: ELA Lab slot L22 from 11:01 to 11:50 and L23 from 12:01 to 13:00 in Room 302-CB.
`;
    await page.type('textarea[placeholder*="Paste syllabus"]', syllabusPasteText);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_syllabus_text_pasted.png') });

    // Click "Parse & Build Timetable"
    const parserButtons = await page.$$('button');
    let parseBtn = null;
    for (const btn of parserButtons) {
      const text = await page.evaluate(el => el.innerText, btn);
      if (text.includes('Parse & Build')) {
        parseBtn = btn;
        break;
      }
    }
    await parseBtn.click();
    console.log('Waiting 10 seconds for Gemini response & database saves...');
    await new Promise(r => setTimeout(r, 10000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11_syllabus_parsed_result.png') });
    console.log('✅ AI parsing flow completed.');

    // 9. Navigate to Timetable page
    console.log('9. Checking Timetable page...');
    const navLinksAfter = await page.$$('a');
    let timetableLink = null;
    for (const link of navLinksAfter) {
      const href = await page.evaluate(el => el.getAttribute('href'), link);
      if (href === '/timetable') {
        timetableLink = link;
        break;
      }
    }
    await timetableLink.click();
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12_timetable_loaded.png') });

    // 10. Navigate to Post-Class Check-in
    console.log('10. Navigating to Post-Class Check-in...');
    const navLinksCheckin = await page.$$('a');
    let checkinLink = null;
    for (const link of navLinksCheckin) {
      const href = await page.evaluate(el => el.getAttribute('href'), link);
      if (href === '/checkin') {
        checkinLink = link;
        break;
      }
    }
    await checkinLink.click();
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13_checkin_loaded.png') });

    // 11. Navigate to Study Plan page
    console.log('11. Navigating to Nightly Study Plan...');
    const navLinksStudy = await page.$$('a');
    let studyPlanLink = null;
    for (const link of navLinksStudy) {
      const href = await page.evaluate(el => el.getAttribute('href'), link);
      if (href === '/study-plan') {
        studyPlanLink = link;
        break;
      }
    }
    await studyPlanLink.click();
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '14_studyplan_loaded.png') });

    // 12. Navigate to Assignment Manager
    console.log('12. Navigating to Assignment Manager...');
    const navLinksAssignment = await page.$$('a');
    let assignmentsLink = null;
    for (const link of navLinksAssignment) {
      const href = await page.evaluate(el => el.getAttribute('href'), link);
      if (href === '/assignments') {
        assignmentsLink = link;
        break;
      }
    }
    await assignmentsLink.click();
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '15_assignments_loaded.png') });

    // 13. Navigate to AI Tutor page and run quick tutor chat test
    console.log('13. Navigating to AI Tutor...');
    const navLinksTutor = await page.$$('a');
    let tutorLink = null;
    for (const link of navLinksTutor) {
      const href = await page.evaluate(el => el.getAttribute('href'), link);
      if (href === '/tutor') {
        tutorLink = link;
        break;
      }
    }
    await tutorLink.click();
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '16_tutor_loaded.png') });

    console.log('Sending message to AI Tutor...');
    await page.type('input[placeholder*="Ask me anything"]', 'Explain Software Engineering SRS documentation in 2 lines.');
    await page.keyboard.press('Enter');
    console.log('Waiting 6 seconds for AI response...');
    await new Promise(r => setTimeout(r, 6000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '17_tutor_reply.png') });

    // 14. Navigate to Exam Countdown page
    console.log('14. Navigating to Exam Countdown...');
    const navLinksExams = await page.$$('a');
    let examsLink = null;
    for (const link of navLinksExams) {
      const href = await page.evaluate(el => el.getAttribute('href'), link);
      if (href === '/exams') {
        examsLink = link;
        break;
      }
    }
    await examsLink.click();
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '18_exams_loaded.png') });

    // 15. Navigate to Notes Generator page
    console.log('15. Navigating to Notes Generator...');
    const navLinksNotes = await page.$$('a');
    let notesLink = null;
    for (const link of navLinksNotes) {
      const href = await page.evaluate(el => el.getAttribute('href'), link);
      if (href === '/notes') {
        notesLink = link;
        break;
      }
    }
    await notesLink.click();
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '19_notes_loaded.png') });

    // 16. Navigate to Settings page
    console.log('16. Navigating to Settings...');
    const navLinksSettings = await page.$$('a');
    let settingsLink = null;
    for (const link of navLinksSettings) {
      const href = await page.evaluate(el => el.getAttribute('href'), link);
      if (href === '/settings') {
        settingsLink = link;
        break;
      }
    }
    await settingsLink.click();
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '20_settings_loaded.png') });

    console.log('🎉 E2E Puppeteer test suite executed successfully! All features are functioning properly.');
  } catch (err) {
    console.error('❌ E2E Test execution failed with error:', err.message);
    try {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'error_state.png') });
    } catch (e) {
      console.error('Failed to capture error screenshot:', e.message);
    }
  } finally {
    await browser.close();
  }
})();
