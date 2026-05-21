/**
 * Utility to extract clean text from PDF files inside the browser using PDF.js
 */

const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js';
const PDFJS_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';

// Dynamically load PDF.js library if not already present
function loadPdfJS() {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) {
      resolve(window.pdfjsLib);
      return;
    }

    const script = document.createElement('script');
    script.src = PDFJS_CDN;
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
      resolve(window.pdfjsLib);
    };
    script.onerror = () => {
      reject(new Error('Failed to load PDF.js parser library. Check network connection.'));
    };
    document.head.appendChild(script);
  });
}

/**
 * Parses an uploaded File object (PDF) and extracts all text content.
 * @param {File} file - The uploaded PDF file
 * @param {Function} onProgress - Callback for parsing progress (0 to 100)
 * @returns {Promise<string>} - Extracted text content
 */
export async function parsePdfText(file, onProgress = () => {}) {
  try {
    onProgress(10);
    const pdfjsLib = await loadPdfJS();
    onProgress(30);

    // Read the file as an ArrayBuffer
    const arrayBuffer = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file buffer.'));
      reader.readAsArrayBuffer(file);
    });
    
    onProgress(50);
    
    // Load the PDF document
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    
    onProgress(70);
    
    let totalText = '';
    const numPages = pdf.numPages;
    
    // Extract text page by page
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      totalText += pageText + '\n\n';
      
      // Calculate intermediate progress
      const progressFraction = 70 + Math.round((i / numPages) * 25);
      onProgress(progressFraction);
    }
    
    onProgress(100);
    
    // Basic formatting cleanup
    const cleanText = totalText
      .replace(/\s+/g, ' ') // collapse multi-spaces
      .trim();
      
    if (!cleanText) {
      throw new Error("PDF seems empty or contains only images/scanned sheets. Please upload a text-based resume PDF.");
    }
    
    return cleanText;
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error(error.message || 'Error occurred while extracting resume text.');
  }
}

/**
 * Basic heuristic parsing to extract segments (Skills, Projects, etc.) client-side
 * for mock analysis or structural detection
 */
export function extractResumeSections(text) {
  const sections = {
    name: 'Unknown Candidate',
    skills: [],
    experience: [],
    projects: [],
    education: []
  };

  // Try to find candidate name (usually at the very beginning of the resume)
  const paragraphs = text.split(/[.\n]+/);
  if (paragraphs.length > 0) {
    const firstLine = paragraphs[0].trim();
    if (firstLine && firstLine.length < 50 && !firstLine.toLowerCase().includes('resume') && !firstLine.toLowerCase().includes('curriculum')) {
      sections.name = firstLine;
    }
  }

  // Common list of skills to search for as a fallback
  const commonTechSkills = [
    'javascript', 'typescript', 'react', 'node.js', 'nodejs', 'express', 'next.js', 'vue', 'angular',
    'python', 'django', 'flask', 'fastapi', 'java', 'spring boot', 'spring', 'c++', 'c#', 'golang', 'rust',
    'sql', 'postgresql', 'mysql', 'mongodb', 'redis', 'firebase', 'supabase', 'sqlite',
    'html', 'css', 'tailwind', 'sass', 'bootstrap', 'git', 'github', 'docker', 'kubernetes', 'aws',
    'gcp', 'azure', 'ci/cd', 'graphql', 'rest api', 'jira', 'agile', 'scrum', 'figma', 'redux', 'webpack',
    'machine learning', 'artificial intelligence', 'deep learning', 'pandas', 'numpy', 'scikit-learn'
  ];

  const lowerText = text.toLowerCase();
  
  // Detect skills present in the resume
  commonTechSkills.forEach(skill => {
    // Exact word boundary checks
    const regex = new RegExp(`\\b${skill.replace('.', '\\.')}\\b`, 'i');
    if (regex.test(lowerText)) {
      // capitalize nicely
      const prettySkill = skill.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      sections.skills.push(prettySkill);
    }
  });

  return sections;
}
