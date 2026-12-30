'use client';

import PolicyLayout from '@/components/layout/PolicyLayout';

export default function PrivacyPolicy() {
  return (
    <PolicyLayout title="Privacy Policy" lastUpdated="December 2026">
      <h2>1. Information We Collect</h2>
      <ul>
        <li>Account information: name, email address, location</li>
        <li>Campaign data: titles, descriptions, goals, images</li>
        <li>Payment details you add so people can pay you: usernames, handles and, if you choose bank transfer, your bank details. We never ask for or keep card numbers</li>
        <li>Identity and business checks: the photos and papers you send us, if you choose to be verified</li>
        <li>Usage data: pages visited, actions taken, device type</li>
        <li>Your internet (IP) address, when you give, share or boost, to help us spot fraud. We scramble it before saving it with that activity. Staff actions are logged with the full address</li>
        <li>Communications: messages sent through the platform</li>
      </ul>

      <h2>2. How We Use Your Information</h2>
      <ul>
        <li>To operate and improve the Honest Need platform</li>
        <li>To display campaign information to the community</li>
        <li>To send transactional and promotional emails (you can opt out at any time)</li>
        <li>To detect fraud and maintain platform security</li>
        <li>To comply with legal obligations</li>
      </ul>

      <h2>3. Payment Information</h2>
      <p>
        Donations go straight from the giver to the campaign owner, using apps such as PayPal, Venmo or Cash App, or a bank transfer. Honest Need never holds that money. A campaign page shows usernames and handles. Bank details, and any email or phone number used for payment, are shown only to people who are logged in and choose to donate to that campaign, or who owe a payment to that person.
      </p>
      <p>
        Card payments to Honest Need itself, such as a Standard campaign or a sponsorship, are handled by Stripe. We never see or keep your card number.
      </p>

      <h2>4. Information Sharing</h2>
      <p>
        We do not sell your personal information. We may share data with:
      </p>
      <ul>
        <li>Service providers who help us operate the platform (hosting, email, picture storage, card payments and the AI features you use)</li>
        <li>Law enforcement when required by law</li>
        <li>Other users as part of normal platform functionality (e.g., your campaign and its location are visible to everyone)</li>
      </ul>

      <h2>5. Data Retention</h2>
      <p>
        We retain your data for as long as your account is active or as needed to provide services. You may request deletion of your account and data at any time by emailing jbowser727@gmail.com.
      </p>
      <p>
        Identity photos and business papers are deleted 90 days after we make a decision about them. You can close your account at any time in Settings. We may keep records of money given or paid, because the law can require it.
      </p>

      <h2>6. Your Rights (GDPR/CCPA)</h2>
      <p>
        You have the right to: access, correct, delete, or export your data. To exercise these rights, contact jbowser727@gmail.com.
      </p>

      <h2>7. Cookies</h2>
      <p>
        We use cookies to keep you logged in and to remember your language. We don&apos;t use advertising cookies. You can turn cookies off in your browser settings, but you won&apos;t be able to log in without them.
      </p>

      <h2>8. Children&apos;s Privacy</h2>
      <p>
        Honest Need is not intended for users under 13 years of age. We do not knowingly collect data from children under 13.
      </p>

      <h2>9. Contact</h2>
      <p>
        Privacy questions can be directed to:<br />
        Email: <strong>jbowser727@gmail.com</strong><br />
        Phone: <strong>(209) 622-9391</strong>
      </p>
    </PolicyLayout>
  );
}
