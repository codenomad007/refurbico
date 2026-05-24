import { ProfileEditor } from "./ProfileEditor";

export default function ProfilePage() {
  return (
    <div className="container" style={{ maxWidth: 720 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>Profile &amp; settings</h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Update how buyers and sellers see you on listings and chat.
        </p>
        <ProfileEditor />
      </section>
    </div>
  );
}
