export default function ShopTermsPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 py-12">
      <div className="glass rounded-2xl shadow-2xl w-full max-w-4xl p-8 border border-primary-200/40 dark:border-slate-700/40">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold gradient-text mb-2">Shop Contract & Terms and Conditions</h1>
          <p className="text-gray-600 dark:text-slate-400">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="prose prose-slate dark:prose-invert max-w-none dark:prose-headings:text-slate-200 dark:prose-p:text-slate-300">
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">1. Shop Agreement</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              By accepting these terms, you agree to enter into a merchant relationship with Meru Logistics. 
              This agreement outlines the terms and conditions for using our logistics services as a registered shop.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">2. Account Registration</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              All shop accounts are subject to approval. Your account will be reviewed and activated by our administration team. 
              You will be notified once your account is approved.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">3. Service Usage</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              As a registered shop, you agree to use Meru Logistics services in accordance with all applicable laws and regulations. 
              You are responsible for maintaining the confidentiality of your login credentials.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">4. Data and Privacy</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              We respect your privacy and handle all shop data in accordance with our privacy policy. 
              Your business information will be used solely for logistics and service delivery purposes.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">5. Account Suspension</h2>
            <p className="text-gray-700 dark:text-slate-300 mb-4">
              Meru Logistics reserves the right to suspend or terminate shop accounts that violate these terms or engage in fraudulent activities.
            </p>
          </section>
        </div>

        <div className="mt-8 text-center">
          <a
            href="/auth/shop/signup"
            className="inline-flex items-center px-6 py-3 bg-secondary-600 hover:bg-secondary-700 text-white font-semibold rounded-lg transition-colors"
          >
            ← Back to Registration
          </a>
        </div>
      </div>
    </div>
  )
}

