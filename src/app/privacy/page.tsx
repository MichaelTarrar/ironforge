import { LegalPage, ProjectLink } from "@/components/legal-page";

export const metadata = { title: "Privacy" };

const sections = [
  { heading: "What is stored", body: <><p>Your email, username, display name and a scrambled (hashed) version of your password. If you add them: date of birth, sex, height, weight, body measurements, injury notes, meals, workouts and records.</p><p>If you work with a coach, their plans, notes and reports about you are stored too. Coach notes are not shown to you in the app.</p></> },
  { heading: "Who can see it", body: <><p>You can see your own logs. A coach assigned to you can see your email, height, sex and athlete profile, including injury notes, plus whichever logs are shared with them: nutrition, workouts or body measurements. Admins can see and manage accounts.</p><p>The demo coach and demo admin accounts are open to anyone who visits. Treat anything you enter here as something other visitors may be able to see, and do not enter real health details.</p></> },
  { heading: "Where it is kept", body: <p>The site runs on Netlify and the data is in a MongoDB Atlas database, both in the United States. Those companies may keep technical logs such as IP addresses. The project does not sell data and has no ads or tracking scripts of its own.</p> },
  { heading: "Cookies", body: <p>One cookie keeps you signed in for up to seven days. Your light or dark choice is saved in your browser.</p> },
  { heading: "Deleting your data", body: <p>You can delete individual meals and workouts in the app. To have your whole account removed, ask on the <ProjectLink />. That page is public, so give only your username. The database is also cleared from time to time to refresh the demo, which removes every account.</p> },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy" intro="Iron Design is a student semester project, not a commercial service. This page says what it stores and who can see it." sections={sections} />;
}
