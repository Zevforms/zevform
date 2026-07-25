'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { SiteHeader } from '@/components/website/site-header'
import { Footer } from '@/components/website/footer'
import { SiteCTA } from '@/components/website/site-cta'

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-background">
      <SiteHeader />

      {/* Content */}
      <main className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          {/* Hero */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground mb-4">
              Terms of Service
            </h1>
            <p className="text-muted/80 text-lg mb-6">
              The terms and conditions that govern your use of Zevform. 
              By using our service, you agree to these terms.
            </p>
            <span className="inline-block px-4 py-2 rounded-full bg-default text-[13px] text-muted/70">
              Last updated January 31, 2026
            </span>
          </div>

          {/* Content */}
          <div className="space-y-8 text-foreground">
            <p className="text-muted leading-relaxed">
              These Terms of Service (&quot;Terms&quot;) govern your access to and use of Zevform&apos;s 
              website, products, and services (&quot;Services&quot;). Please read these Terms carefully, 
              and contact us if you have any questions.
            </p>

            <p className="text-muted leading-relaxed">
              By accessing or using our Services, you agree to be bound by these Terms and 
              by our Privacy Policy. If you don&apos;t agree to these Terms, you may not use 
              our Services.
            </p>

            <h2 className="text-xl font-semibold text-foreground pt-4">Using Zevform</h2>
            
            <p className="text-muted leading-relaxed">
              You may use our Services only if you can form a binding contract with Zevform, 
              and only in compliance with these Terms and all applicable laws. You must be 
              at least 13 years old to use our Services. If you&apos;re under 18, you represent 
              that your legal guardian has reviewed and agreed to these Terms.
            </p>

            <p className="text-muted leading-relaxed">
              When you create an account, you must provide accurate and complete information. 
              You are solely responsible for the activity on your account, and you must keep 
              your password secure. You must notify us immediately of any breach of security 
              or unauthorized use of your account.
            </p>

            <h2 className="text-xl font-semibold text-foreground pt-4">Your content</h2>
            
            <p className="text-muted leading-relaxed">
              You retain ownership of any intellectual property rights that you hold in the 
              content you create using Zevform. In short, what belongs to you stays yours.
            </p>

            <p className="text-muted leading-relaxed">
              When you upload, submit, or create content using our Services, you grant Zevform 
              a worldwide, non-exclusive, royalty-free license to use, host, store, reproduce, 
              modify, and distribute that content solely for the purpose of operating, 
              developing, and improving our Services.
            </p>

            <h2 className="text-xl font-semibold text-foreground pt-4">Acceptable use</h2>
            
            <p className="text-muted leading-relaxed">
              You agree not to misuse our Services. For example, you must not:
            </p>

            <ul className="list-disc list-inside text-muted space-y-2 ml-4">
              <li>Use the Services for any unlawful purposes</li>
              <li>Violate any applicable laws or regulations</li>
              <li>Infringe the rights of others</li>
              <li>Collect information about users without their consent</li>
              <li>Interfere with or disrupt the Services</li>
              <li>Attempt to gain unauthorized access to our systems</li>
              <li>Send spam or unsolicited messages through our platform</li>
            </ul>

            <h2 className="text-xl font-semibold text-foreground pt-4">Paid plans</h2>
            
            <p className="text-muted leading-relaxed">
              Some of our Services require payment. If you subscribe to a paid plan, you agree 
              to pay the applicable fees. Fees are non-refundable except as required by law or 
              as explicitly stated in our refund policy. We offer a 14-day money-back guarantee 
              on all paid plans.
            </p>

            <p className="text-muted leading-relaxed">
              We may change our fees at any time. If we change fees for a Service you&apos;re 
              already using, we&apos;ll give you at least 30 days&apos; notice before the change 
              takes effect.
            </p>

            <h2 className="text-xl font-semibold text-foreground pt-4">Termination</h2>
            
            <p className="text-muted leading-relaxed">
              You can stop using our Services at any time. We may suspend or terminate your 
              access to the Services at any time for any reason, including if we reasonably 
              believe you have violated these Terms.
            </p>

            <p className="text-muted leading-relaxed">
              Upon termination, your right to use the Services will immediately cease. You 
              may export your data before termination. We will delete your data within 30 
              days of account termination, unless required by law to retain it.
            </p>

            <h2 className="text-xl font-semibold text-foreground pt-4">Disclaimers</h2>
            
            <p className="text-muted leading-relaxed">
              Our Services are provided &quot;as is&quot; without warranty of any kind. We disclaim 
              all warranties, express or implied, including implied warranties of 
              merchantability, fitness for a particular purpose, and non-infringement.
            </p>

            <h2 className="text-xl font-semibold text-foreground pt-4">Limitation of liability</h2>
            
            <p className="text-muted leading-relaxed">
              To the maximum extent permitted by law, Zevform shall not be liable for any 
              indirect, incidental, special, consequential, or punitive damages, or any loss 
              of profits or revenues, whether incurred directly or indirectly, or any loss 
              of data, use, goodwill, or other intangible losses.
            </p>

            <h2 className="text-xl font-semibold text-foreground pt-4">Changes to these terms</h2>
            
            <p className="text-muted leading-relaxed">
              We may revise these Terms from time to time. If we make changes, we&apos;ll 
              notify you by revising the date at the top of this page and, in some cases, 
              we may provide you with additional notice. Your continued use of the Services 
              after the changes take effect means you agree to the revised Terms.
            </p>

            <h2 className="text-xl font-semibold text-foreground pt-4">Contact us</h2>
            
            <p className="text-muted leading-relaxed">
              If you have any questions about these Terms, please contact us at{' '}
              <a href="mailto:support@zevform.com" className="text-accent hover:underline">
                support@zevform.com
              </a>.
            </p>
          </div>
        </div>
      </main>

      <SiteCTA />
      <Footer />
    </div>
  )
}
