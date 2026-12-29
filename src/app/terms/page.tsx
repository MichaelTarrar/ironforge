import { LegalPage, ProjectLink } from "@/components/legal-page";

export const metadata = { title: "Terms" };

const sections = [
  { heading: "Not medical advice", body: <p>Weight suggestions, calorie targets and plans come from simple rules and from what people type in. They are not medical, nutrition or coaching advice. Talk to a professional before you change your training or diet, and stop if something hurts.</p> },
  { heading: "Plans and prices", body: <p>The prices are part of the demonstration. No payment is taken and no card details are collected. An admin can approve or decline a plan request.</p> },
  { heading: "Your account", body: <p>Use a password you do not use anywhere else. Do not upload anything illegal or abusive, pretend to be someone else, or try to break the site or get at other people&apos;s data.</p> },
  { heading: "Demo accounts", body: <p>The demo accounts are shared by every visitor. Other people can change what you see in them, and the data is reset from time to time.</p> },
  { heading: "No guarantees", body: <p>The site is provided as it is. It may be changed, reset or taken offline without notice, and saved data may be lost.</p> },
  { heading: "Credits and questions", body: <p>Iron Design is based on an open project by Abdullah Hassan. Ask questions on the <ProjectLink />.</p> },
];

export default function TermsPage() {
  return <LegalPage title="Terms" intro="Iron Design is a student semester project. By using it you agree to the points below." sections={sections} />;
}
