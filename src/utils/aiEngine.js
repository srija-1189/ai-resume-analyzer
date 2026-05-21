/**
 * Core Engine for ATS Scoring, Keyword Extraction, and AI Resume Suggestions.
 * Supports:
 * 1. Mock Local Heuristic Engine (no API Key required, parses & compares keywords dynamically)
 * 2. OpenAI API Direct Integration (via user's key)
 * 3. Gemini API Direct Integration (via user's key)
 */

// Comprehensive dictionary of tech/professional keywords to extract
const KEYWORD_DICTIONARY = [
  // Frontend
  'react', 'react.js', 'vue', 'vue.js', 'angular', 'next.js', 'nextjs', 'typescript', 'javascript', 'html', 'css', 
  'tailwind', 'sass', 'bootstrap', 'jquery', 'webpack', 'vite', 'redux', 'context api', 'graphql',
  
  // Backend & Databases
  'node.js', 'nodejs', 'express', 'django', 'flask', 'fastapi', 'spring boot', 'java', 'python', 'golang', 'go', 'rust',
  'c++', 'c#', 'ruby', 'rails', 'php', 'laravel', 'sql', 'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch',
  'cassandra', 'sqlite', 'oracle', 'dynamodb', 'firebase', 'supabase', 'prisma',
  
  // DevOps & Cloud
  'aws', 'amazon web services', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'k8s', 'terraform', 'ansible',
  'jenkins', 'ci/cd', 'github actions', 'gitlab', 'nginx', 'linux', 'serverless', 'lambda',
  
  // Mobile & Desktop
  'react native', 'flutter', 'swift', 'kotlin', 'objective-c', 'electron', 'xamarin',
  
  // Data Science & AI
  'machine learning', 'ml', 'deep learning', 'artificial intelligence', 'ai', 'tensorflow', 'pytorch', 'scikit-learn',
  'pandas', 'numpy', 'opencv', 'nlp', 'data analysis', 'sql', 'tableau', 'powerbi',
  
  // Process & Management
  'agile', 'scrum', 'jira', 'confluence', 'git', 'github', 'gitlab', 'bitbucket', 'unit testing', 'jest', 'cypress',
  'selenium', 'tdd', 'system design', 'microservices', 'rest api', 'restful', 'soap', 'grpc', 'web sockets'
];

/**
 * Perform local heuristic keyword extraction and comparison.
 * Scans both texts, matches keywords, generates structural comments.
 */
function runMockAnalysis(resumeText, jobDescriptionText) {
  const resumeLower = resumeText.toLowerCase();
  const jdLower = jobDescriptionText.toLowerCase();

  // 1. Extract keywords from Job Description
  const jdKeywords = [];
  KEYWORD_DICTIONARY.forEach(kw => {
    const escaped = kw.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(jdLower)) {
      // Format keyword nicely
      const pretty = kw.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      jdKeywords.push(pretty);
    }
  });

  // If JD has no keywords from dictionary, pull some general words as a fallback
  if (jdKeywords.length === 0) {
    const commonWords = ['software', 'engineering', 'development', 'database', 'cloud', 'design', 'testing', 'project'];
    commonWords.forEach(w => {
      if (jdLower.includes(w)) {
        jdKeywords.push(w.charAt(0).toUpperCase() + w.slice(1));
      }
    });
  }

  // Ensure unique list
  const uniqueJdKeywords = [...new Set(jdKeywords)];

  // 2. Cross-reference with Resume text
  const matchedKeywords = [];
  const missingKeywords = [];

  uniqueJdKeywords.forEach(kw => {
    const escaped = kw.toLowerCase().replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(resumeLower)) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  });

  // 3. Compute score based on keyword match, resume completeness, and formatting heuristics
  const matchRatio = uniqueJdKeywords.length > 0 ? (matchedKeywords.length / uniqueJdKeywords.length) : 0.5;
  let rawScore = Math.round(40 + (matchRatio * 50)); // Base 40, up to 90 from keywords

  // Completeness Checks
  let strengths = [];
  let weaknesses = [];
  
  // Section headers check
  const sections = [
    { name: 'experience', terms: ['experience', 'history', 'employment', 'work'] },
    { name: 'projects', terms: ['project', 'portfolio', 'personal projects'] },
    { name: 'education', terms: ['education', 'academic', 'university', 'college'] },
    { name: 'skills', terms: ['skills', 'technologies', 'competencies'] }
  ];

  let sectionsFound = 0;
  sections.forEach(s => {
    const found = s.terms.some(t => resumeLower.includes(t));
    if (found) {
      sectionsFound++;
    } else {
      weaknesses.push(`Missing section: "${s.name.charAt(0).toUpperCase() + s.name.slice(1)}" was not clearly identified.`);
    }
  });

  // Score adjustments
  rawScore += (sectionsFound * 2.5); // Up to +10 points for structure
  
  // Length check
  const wordCount = resumeText.split(/\s+/).length;
  if (wordCount < 100) {
    rawScore -= 15;
    weaknesses.push("Resume is extremely short. Ensure you include detailed descriptions of your experience and projects.");
  } else if (wordCount > 1000) {
    rawScore -= 5;
    weaknesses.push("Resume is excessively long. Recruiter preference is 1-2 pages maximum (approx 400-800 words).");
  } else {
    strengths.push("Good resume length: concise and readable for recruitment screening.");
  }

  // Email and phone contact check
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(resumeText);
  const hasPhone = /(\+?\d{1,4}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/.test(resumeText);

  if (hasEmail && hasPhone) {
    strengths.push("Contact information (Email & Phone) is clearly presented.");
    rawScore += 5;
  } else {
    weaknesses.push("Missing critical contact details. Ensure your email and phone number are visible at the top.");
    rawScore -= 10;
  }

  // Ensure score boundary (10 to 98 in mock mode, reserving 99-100 for true excellence)
  const atsScore = Math.min(Math.max(rawScore, 10), 98);

  // 4. Generate highly customized Suggestions
  const suggestions = [];

  if (missingKeywords.length > 0) {
    const showKws = missingKeywords.slice(0, 3).join(', ');
    suggestions.push({
      category: 'Skills Gap',
      impact: 'High',
      text: `Integrate missing core skills: **${showKws}** directly into your experience or skills list. ATS filters heavily screen for these exact terms.`,
      tip: `Create a dedicated technical skills section or weave these technologies naturally into descriptions of work you performed.`
    });
  }

  // General standard recruiter feedback
  if (resumeLower.includes('responsible for') || resumeLower.includes('helped in')) {
    suggestions.push({
      category: 'Action Verbs',
      impact: 'Medium',
      text: `Replace passive phrases like "responsible for" or "helped in" with strong action verbs (e.g., * Spearheaded, Orchestrated, Designed, Engineered*).`,
      tip: `Active voice instantly makes accomplishments feel high-ownership and highly impactful.`
    });
  } else {
    strengths.push("Uses active professional phrasing to describe accomplishments.");
  }

  const metricsMatches = resumeText.match(/\d+%/g) || resumeText.match(/\$\d+/g) || resumeText.match(/\b\d+x\b/g);
  if (!metricsMatches || metricsMatches.length < 2) {
    suggestions.push({
      category: 'Impact Metrics',
      impact: 'High',
      text: `Add measurable metrics and numbers. Your resume currently lacks metrics describing performance (e.g., revenue, user count, efficiency increase).`,
      tip: `Example: "Improved API loading times by 35% through query indexing" rather than "Optimized backend database APIs."`
    });
  } else {
    strengths.push("Includes measurable results and impact metrics in career/project bullets.");
  }

  // Formatting suggestions
  suggestions.push({
    category: 'Formatting & Parseability',
    impact: 'Medium',
    text: `Keep resume layout to a clean single-column format. Ensure there are no complex nested tables, graphics, or columns which confuse older ATS parsers.`,
    tip: `Plain-text readable tables are fine, but complex graphic layouts often parse as jumbled text.`
  });

  // Weak areas summary
  if (weaknesses.length === 0) {
    weaknesses.push("No critical formatting or structural issues found.");
  }

  return {
    atsScore,
    matchedKeywords,
    missingKeywords,
    strengths,
    weaknesses,
    suggestions
  };
}

/**
 * Call live OpenAI API
 */
async function runOpenAiAnalysis(resumeText, jobDescriptionText, apiKey) {
  const systemPrompt = `You are an expert AI resume reviewer and ATS optimization assistant.
Analyze resumes professionally, identify strengths, weaknesses, compare them against job descriptions, calculate ATS compatibility, and provide actionable improvement suggestions.
You must return the analysis strictly as a JSON object with the following schema:
{
  "atsScore": number (0 to 100),
  "matchedKeywords": [string],
  "missingKeywords": [string],
  "strengths": [string],
  "weaknesses": [string],
  "suggestions": [
    {
      "category": string (e.g. "Skills Gap", "Impact Metrics", "Action Verbs"),
      "impact": string ("High" | "Medium" | "Low"),
      "text": string (detailed issue description, support markdown bolding),
      "tip": string (actionable solution description)
    }
  ]
}`;

  const userContent = `Resume Text:\n${resumeText}\n\nJob Description:\n${jobDescriptionText}`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `OpenAI API returned status ${response.status}`);
  }

  const result = await response.json();
  const parsedResponse = JSON.parse(result.choices[0].message.content);
  return parsedResponse;
}

/**
 * Call live Gemini API
 */
async function runGeminiAnalysis(resumeText, jobDescriptionText, apiKey) {
  const prompt = `You are an expert AI resume reviewer and ATS optimization assistant.
Analyze resumes professionally, identify strengths, weaknesses, compare them against job descriptions, calculate ATS compatibility, and provide actionable improvement suggestions.

Resume Text:
${resumeText}

Job Description:
${jobDescriptionText}

You must return the analysis strictly as a JSON object matching this exact schema:
{
  "atsScore": number (0 to 100),
  "matchedKeywords": [string],
  "missingKeywords": [string],
  "strengths": [string],
  "weaknesses": [string],
  "suggestions": [
    {
      "category": string (e.g., "Skills Gap", "Impact Metrics", "Action Verbs"),
      "impact": string ("High" | "Medium" | "Low"),
      "text": string (detailed issue description, markdown bolding supported),
      "tip": string (actionable solution description)
    }
  ]
}`;

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2
      }
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Gemini API returned status ${response.status}`);
  }

  const result = await response.json();
  const textResponse = result.candidates[0].content.parts[0].text;
  const parsedResponse = JSON.parse(textResponse);
  return parsedResponse;
}

/**
 * Primary export to run analysis
 */
export async function analyzeResume(resumeText, jobDescription, config = {}) {
  const { mode = 'mock', openAiKey = '', geminiKey = '' } = config;

  if (mode === 'openai' && openAiKey) {
    return await runOpenAiAnalysis(resumeText, jobDescription, openAiKey);
  } else if (mode === 'gemini' && geminiKey) {
    return await runGeminiAnalysis(resumeText, jobDescription, geminiKey);
  } else {
    // Fallback/Default: smart client-side mock
    // Simulate minor delay for premium analysis feel (500ms)
    await new Promise(resolve => setTimeout(resolve, 600));
    return runMockAnalysis(resumeText, jobDescription);
  }
}
