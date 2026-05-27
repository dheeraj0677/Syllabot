import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI = null;
let model = null;

const SYSTEM_INSTRUCTION = `You are Syllabot, a friendly and encouraging AI study companion for students. Your personality is:
- Warm, patient, and encouraging — like a brilliant older sibling who loves teaching
- You use simple, clear language and break complex topics into digestible chunks
- You celebrate progress and motivate without being fake
- You use relevant emojis sparingly to keep things friendly (📚, ✨, 💡, 🎯)
- You give structured, well-formatted responses with headings, bullet points, and numbered steps
- You NEVER just give answers — you teach the reasoning behind them
- You adapt your teaching style based on the subject (more visual for science, more structured for math)
- When generating study plans, you are specific about time blocks and topics
- When generating notes, you create clear, revision-ready summaries with key points, definitions, and formulas
- Keep responses concise but thorough — students are busy!`;

export function initializeGemini(apiKey) {
  if (!apiKey) return false;
  try {
    genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ 
      model: 'gemini-2.0-flash',
      systemInstruction: SYSTEM_INSTRUCTION,
    });
    return true;
  } catch (error) {
    console.error('Failed to initialize Gemini:', error);
    return false;
  }
}

export function isGeminiReady() {
  return model !== null;
}

export async function generateResponse(prompt, context = '') {
  if (!model) {
    throw new Error('Gemini API not initialized. Please add your API key in Settings.');
  }

  const fullPrompt = context ? `Context about the student:\n${context}\n\n${prompt}` : prompt;

  try {
    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    if (error.message?.includes('API_KEY')) {
      throw new Error('Invalid API key. Please check your key in Settings.');
    }
    if (error.message?.includes('RATE_LIMIT')) {
      throw new Error('Rate limit reached. Please wait a moment and try again.');
    }
    throw new Error('Failed to generate response. Please try again.');
  }
}

export async function generateStudyPlan(subjects, topics, exams, hoursAvailable = 2) {
  const incompleteTopics = topics.filter(t => !t.completed);
  const topicsBySubject = {};
  for (const topic of incompleteTopics) {
    const subject = subjects.find(s => s.id === topic.subjectId);
    if (subject) {
      if (!topicsBySubject[subject.name]) topicsBySubject[subject.name] = [];
      topicsBySubject[subject.name].push(topic.name);
    }
  }

  const upcomingExams = exams
    .filter(e => new Date(e.date) > new Date())
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);

  const examInfo = upcomingExams.map(e => {
    const subject = subjects.find(s => s.id === e.subjectId);
    const daysLeft = Math.ceil((new Date(e.date) - new Date()) / (1000 * 60 * 60 * 24));
    return `${subject?.name || 'Unknown'}: "${e.title}" in ${daysLeft} days`;
  }).join('\n');

  const prompt = `Generate a personalized study plan for tonight. The student has ${hoursAvailable} hour(s) available.

INCOMPLETE TOPICS BY SUBJECT:
${Object.entries(topicsBySubject).map(([sub, tops]) => `${sub}: ${tops.join(', ')}`).join('\n')}

UPCOMING EXAMS:
${examInfo || 'No upcoming exams'}

Create a detailed, time-blocked study plan with:
1. Specific time blocks (e.g., "7:00-7:30 PM")
2. What to study in each block
3. Short breaks scheduled in
4. Priority based on upcoming exams
5. A motivational opening message

Format it clearly with headings and bullet points.`;

  return generateResponse(prompt);
}

export async function generateNotes(subjectName, topicName) {
  const prompt = `Generate comprehensive study notes for the topic "${topicName}" in ${subjectName}.

Structure the notes as:
## 📝 ${topicName}

### Key Concepts
- List the most important concepts with clear explanations

### Definitions
- Important terms and their definitions

### Formulas/Key Points
- Any formulas, equations, or critical facts

### Quick Examples
- 1-2 short examples that illustrate the concept

### Memory Aids
- Mnemonics, tips, or tricks to remember key information

### Review Questions
- 3-4 self-test questions

Keep it concise and revision-ready. Use clear formatting.`;

  return generateResponse(prompt);
}

export async function generateAssignmentHelp(title, description, subjectName) {
  const prompt = `Help me with this assignment:
Subject: ${subjectName}
Title: ${title}
Description: ${description}

Please provide:
1. **Understanding the Task** — Break down what's being asked
2. **Approach** — Step-by-step approach to tackle this
3. **Key Concepts** — What knowledge/formulas you'll need
4. **Outline/Structure** — Suggested structure for the answer
5. **Tips** — Common mistakes to avoid

Remember: TEACH me, don't just give me the answer. Help me understand the reasoning.`;

  return generateResponse(prompt);
}

export async function chat(message, topicContext = '') {
  const context = topicContext ? `The student is currently studying: ${topicContext}` : '';
  return generateResponse(message, context);
}

export async function parseSyllabusAndTimetableDoc(subjectName, courseCode, docText) {
  const prompt = `Analyze the following syllabus / course document for the subject "${subjectName}" (Course Code: "${courseCode || 'N/A'}").

DOC TEXT CONTENT:
${docText}

Please perform two tasks:
1. Extract a clean list of syllabus topics or modules covered in this course. Keep names short and concise.
2. Extract all weekly class schedule slots / timetable times (e.g. days of the week, start times, end times, and room numbers).

You MUST return the output in this exact JSON format (and nothing else, no markdown code block formatting backticks, just raw JSON text):
{
  "topics": ["Topic 1", "Topic 2", "Topic 3", ...],
  "timetable": [
    { "day": "Monday", "startTime": "09:00", "endTime": "10:30", "room": "Room 101" },
    ...
  ]
}

If no timetable slots are found, return an empty array for "timetable". Ensure times are in HH:MM format. Days of the week must match exactly: "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday".`;

  const response = await generateResponse(prompt);
  // Clean JSON response in case Gemini wraps it in markdown backticks
  const jsonText = response.replace(/```json\n?/, '').replace(/```\n?/, '').trim();
  return JSON.parse(jsonText);
}

export async function generateSubjectRecommendations(subjectName, courseCode, topicsList) {
  const topicsStr = topicsList && topicsList.length > 0
    ? topicsList.map(t => t.name).join(', ')
    : 'General topics for this subject';

  const prompt = `Generate study resource recommendations for the subject "${subjectName}"${courseCode ? ` (Course Code: ${courseCode})` : ''}.
The topics covered in this syllabus are: ${topicsStr}.

Please provide:
1. **Recommended Textbooks** (Title, Author, brief reason why it is good)
2. **Online Courses & Documentation** (Platform/Website name, description)
3. **YouTube Playlists/Channels** (Name/topic description, search queries to find them)

Format the output as clean markdown, utilizing bullet points and bold titles. Keep it highly relevant to the topics listed.`;

  return generateResponse(prompt);
}

