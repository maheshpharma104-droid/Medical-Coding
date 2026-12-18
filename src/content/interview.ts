/* Interview practice content written for this platform: common question types in medical coding job interviews,
 * with points a strong answer covers. Practice material only; it does not promise or lead to a job. */
export interface InterviewQ { q: string; points: string[]; tip?: string }
export interface InterviewSet { key: string; title: string; color: string; questions: InterviewQ[] }

export const INTERVIEW_SETS: InterviewSet[] = [
  {
    key: "hr", title: "About you", color: "#2348C7", questions: [
      { q: "Tell me about yourself.", points: ["Your education (for example, life sciences or pharmacy) in one line", "Your coding training: which code sets and specialties", "What you practised: number of charts, accuracy reached", "Why coding, and what you want to learn next"], tip: "Keep it to about one minute. End on why you fit this role." },
      { q: "Why do you want to be a medical coder?", points: ["Interest in clinical documentation and detail work", "Link to your background", "Coding's role in accurate records and correct payment"] },
      { q: "How do you handle a daily target you are struggling to meet?", points: ["Accuracy first, never rush into errors", "Find the cause: chart type, lookups, unclear notes", "Ask your lead early; use references and templates", "Track improvement day by day"] },
      { q: "What would you do if you did not know how to code something?", points: ["Check the Index, then the Tabular notes and guidelines", "Check the project SOP or client rules", "Ask a senior or raise a query if the note is unclear", "Never guess"] },
    ],
  },
  {
    key: "icd", title: "Diagnosis coding (ICD-10-CM)", color: "#0B7A5A", questions: [
      { q: "Explain the structure of an ICD-10-CM code.", points: ["3 to 7 characters; first is a letter", "First 3 = category; after the decimal = more detail", "7th character for injuries and some others (A, D, S)", "Placeholder X fills empty positions"] },
      { q: "What is the difference between Excludes1 and Excludes2?", points: ["Excludes1: never report the two codes together", "Excludes2: not part of this code, both may be reported", "Example: a condition and its separate, coexisting condition"] },
      { q: "How do you code uncertain diagnoses?", points: ["Outpatient: do not code probable, suspected, rule out; code symptoms", "Inpatient: uncertain diagnoses at discharge are coded as established", "Always check the setting first"] },
      { q: "How do you code hypertension with chronic kidney disease?", points: ["Linked by default unless the provider says otherwise", "I12.- with the N18.- stage, not I10", "If heart failure is also present, I13.- plus the heart failure type"] },
    ],
  },
  {
    key: "hcc", title: "Risk adjustment (HCC)", color: "#8E4EC6", questions: [
      { q: "What is risk adjustment and why does it matter?", points: ["Plans are paid by how sick members are", "Diagnoses map to HCCs that build a risk score", "Must be documented and supported every calendar year"] },
      { q: "What is MEAT? Give an example.", points: ["Monitor, Evaluate, Assess/Address, Treat", "Example: 'CKD 3b, stable, repeat renal panel in 3 months'", "Problem list alone is not enough"] },
      { q: "A condition appears only in the past medical history. Do you code it?", points: ["Not as a current condition unless addressed with MEAT", "May need a history (Z) code if relevant", "Query if the note suggests it is active but unclear"] },
    ],
  },
  {
    key: "proc", title: "Procedures, E/M and CPT concepts", color: "#E0663F", questions: [
      { q: "What are the main sections of CPT?", points: ["Category I: E/M, Anesthesia, Surgery, Radiology, Pathology and Laboratory, Medicine", "Category II: quality tracking", "Category III: emerging technology", "CPT is AMA-owned and licensed"] },
      { q: "How do you choose an office visit level?", points: ["By MDM (or total time on the date)", "MDM = problems, data, risk; two of three", "Example: prescription drug management = moderate risk"] },
      { q: "What is the surgical package?", points: ["Routine pre-op care on the day, the operation, closure, normal post-op care", "Not reported separately", "Edits such as NCCI list pairs not reported together"] },
      { q: "When would you use a modifier?", points: ["Only when the documentation supports what it says", "Examples: side (RT/LT), a separate service on the same day", "Never just to get a claim paid"] },
    ],
  },
  {
    key: "quality", title: "Quality and compliance", color: "#5E6880", questions: [
      { q: "What does accuracy mean in a coding team, and how is it measured?", points: ["Audit of a sample of charts against documentation", "Errors: wrong, missed or unsupported codes", "Typical client targets are 95% or higher"] },
      { q: "What is a compliant query?", points: ["A non-leading question to the provider", "Presents the clinical facts and options, including 'other' or 'unable to determine'", "Never suggests a diagnosis to raise payment"] },
      { q: "How do you protect patient information at work?", points: ["Access only what the job needs", "No screenshots, personal devices or sharing", "Follow the company's privacy and security policy"] },
    ],
  },
];

export const RESUME_TIPS = [
  "Lead with your coding training: code sets (ICD-10-CM, CPT concepts, HCC, E/M) and specialties practised.",
  "Give numbers you can show: charts coded and accuracy reached on this platform. Say clearly that it was simulated training.",
  "Do not call a simulated internship 'work experience' or 'employment'. Write 'Simulated coding internship (training)'.",
  "Do not list a certification you have not earned from the certifying body. A certificate from this platform is not a professional coding credential.",
  "Keep it to one page, with a short skills section: Index/Tabular navigation, guidelines, MEAT, MDM, query basics.",
];
