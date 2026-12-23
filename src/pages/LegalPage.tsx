import { CAMPUS_INFO } from '../data/campusData';

export function LegalPage({ type }: { type: 'terms' | 'privacy' }) {
  const isTerms = type === 'terms';

  const sections = isTerms
    ? [
        {
          title: '01. Campus Use & Eligibility',
          body: `This portal is intended for students, faculty, staff, and authorized guests of ${CAMPUS_INFO.university}. By registering an account, you confirm that your name, roll number, and department details are accurate.`,
        },
        {
          title: '02. Menu Availability & Pricing',
          body: 'All dish prices are displayed in Indian Rupees (INR). Items marked Sold Out cannot be added to a tray. Canteen administrators may update seasonal items, preparation estimates, and prices without prior notice.',
        },
        {
          title: '03. Pickup Tokens & Counter Payment',
          body: 'Every confirmed order receives a sequential daily pickup token (for example, SSU-104). No online payment card is charged on this site. Students agree to show their token number and pay the exact displayed total in cash or approved campus method when collecting their order.',
        },
        {
          title: '04. Order Cancellations & Uncollected Trays',
          body: 'Orders may be cancelled by the student only while the status remains Placed. Once the kitchen begins preparing an order, it cannot be cancelled online. Freshly prepared items uncollected more than 45 minutes after reaching Ready for Pickup may be cleared by the canteen staff.',
        },
        {
          title: '05. Responsible Conduct',
          body: 'Users must not place prank or duplicate orders, impersonate another student roll number, or attempt to alter order records. Repeated misuse may lead to temporary account restriction by the canteen administrator.',
        },
      ]
    : [
        {
          title: '01. Information We Collect',
          body: 'When you sign in and complete your campus profile, we store your verified email address, full name, university roll number or staff ID, academic department, semester, and contact phone number. When you place an order, we record ordered dishes, token number, notes, and timestamps.',
        },
        {
          title: '02. How Your Data Is Used',
          body: 'Your details are used strictly to identify pickup orders accurately at the campus counter, display real-time preparation updates inside My Orders, and allow authorized canteen staff to resolve Contact Us inquiries.',
        },
        {
          title: '03. Data Isolation & Security',
          body: 'Student profiles and order histories are stored in Cloud Firestore protected by strict role-based security rules. Only you and verified canteen administrators can view your profile or order history. Contact Us inquiries are readable solely by canteen administrators.',
        },
        {
          title: '04. Cookies & Authentication',
          body: 'Authentication is handled securely through Firebase Authentication. No third-party advertising trackers or payment card credentials are collected or stored by this application.',
        },
        {
          title: '05. Account Updates & Data Requests',
          body: `You may update your university profile information at any time from the Signup / Profile screen. For questions regarding order record removal or privacy, reach the desk at ${CAMPUS_INFO.email}.`,
        },
      ];

  return (
    <article className="max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-10">
      <header className="space-y-2 border-b border-[#E5DACD] pb-6">
        <p className="text-xs font-medium text-[#B8502F]">
          {CAMPUS_INFO.university} · Policy Document
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#261C15]">
          {isTerms ? 'Terms & Conditions' : 'Privacy Policy'}
        </h1>
        <p className="text-xs text-[#6B5B4E]">Last updated: December 2026</p>
      </header>

      <div className="space-y-8">
        {sections.map((section) => (
          <section key={section.title} className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[#261C15]">{section.title}</h2>
            <p className="text-[15px] text-[#6B5B4E] leading-[1.7]">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
