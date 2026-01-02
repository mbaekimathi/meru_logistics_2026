export default function EmployeeTermsPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 py-12">
      <div className="glass rounded-2xl shadow-2xl w-full max-w-4xl p-8 border border-primary-200/40 dark:border-slate-700/40">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold gradient-text mb-2">Employee Contract & Terms and Conditions</h1>
          <p className="text-gray-600 dark:text-slate-400">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="prose prose-slate dark:prose-invert max-w-none dark:prose-headings:text-slate-200 dark:prose-p:text-slate-300">
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">1. Employment Agreement</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              By accepting these terms, you agree to enter into an employment relationship with Meru Logistics. 
              This agreement outlines the terms and conditions of your employment.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">2. Job Responsibilities</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              As an employee of Meru Logistics, you are expected to:
            </p>
            <ul className="list-disc list-inside text-gray-700 dark:text-slate-300 space-y-2 ml-4">
              <li>Perform your assigned duties with professionalism and integrity</li>
              <li>Maintain confidentiality of company information</li>
              <li>Follow all company policies and procedures</li>
              <li>Report to work on time and maintain good attendance</li>
              <li>Respect colleagues, customers, and company property</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">3. Code of Conduct</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              All employees must adhere to the following code of conduct:
            </p>
            <ul className="list-disc list-inside text-gray-700 dark:text-slate-300 space-y-2 ml-4">
              <li>Maintain high ethical standards in all business dealings</li>
              <li>Treat all customers and colleagues with respect and dignity</li>
              <li>Avoid conflicts of interest</li>
              <li>Comply with all applicable laws and regulations</li>
              <li>Protect company assets and information</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">4. Compensation and Benefits</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              Your compensation and benefits will be as outlined in your employment offer letter. 
              All payments will be made in accordance with company policies and applicable labor laws.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">5. Confidentiality</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              You agree to maintain the confidentiality of all proprietary information, trade secrets, 
              customer data, and other confidential information belonging to Meru Logistics, both during 
              and after your employment.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">6. Termination</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              Employment may be terminated by either party with appropriate notice as per company policy 
              and applicable labor laws. Grounds for immediate termination include but are not limited to:
            </p>
            <ul className="list-disc list-inside text-gray-700 dark:text-slate-300 space-y-2 ml-4">
              <li>Violation of company policies</li>
              <li>Misconduct or unethical behavior</li>
              <li>Breach of confidentiality</li>
              <li>Failure to perform job duties satisfactorily</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">7. Data Protection</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              Your personal data will be processed in accordance with our Privacy Policy and applicable 
              data protection laws. By accepting these terms, you consent to the collection, processing, 
              and storage of your personal information as necessary for employment purposes.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">8. Acceptance</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              By checking the acceptance box during registration, you acknowledge that you have read, 
              understood, and agree to be bound by these Employee Contract & Terms and Conditions.
            </p>
          </section>

          <div className="mt-8 pt-6 border-t border-primary-200/30 dark:border-slate-700/40">
            <p className="text-sm text-gray-600 dark:text-slate-400">
              If you have any questions about these terms, please contact the HR department at 
              <a href="mailto:hr@merulogistics.com" className="text-primary-600 dark:text-primary-400 hover:underline ml-1">
                hr@merulogistics.com
              </a>
            </p>
          </div>
        </div>

        <div className="mt-8 text-center">
          <a
            href="/auth/employee/signup"
            className="inline-block px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 dark:from-primary-600 dark:to-primary-700 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
          >
            Back to Sign Up
          </a>
        </div>
      </div>
    </div>
  )
}

