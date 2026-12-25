import type { FormEvent } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { about, experience, person, skills, tools } from "@/content/profile";

export type Panel = "about" | "contact";

interface Props {
  panel: Panel | null;
  onClose: () => void;
}

const AboutPanel = () => (
  <>
    <SheetTitle className="ldp-title">ABOUT ME</SheetTitle>
    <SheetDescription className="ldp-lead">
      {person.name}, {person.role}
    </SheetDescription>
    {about.map((paragraph) => (
      <p key={paragraph}>{paragraph}</p>
    ))}

    <h3>// experience</h3>
    {experience.map((job) => (
      <article key={job.company}>
        <h4>{job.title}</h4>
        <div className="ldp-row">
          <span>{job.company}</span>
          <b>{job.dates}</b>
        </div>
        <ul>
          {job.highlights.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>
      </article>
    ))}

    <h3>// skills</h3>
    {skills.map((group) => (
      <section key={group.title}>
        <h4>{group.title}</h4>
        {group.items.map((skill) => (
          <div className="ldp-row" key={skill.name}>
            <span>{skill.name}</span>
            <b>{skill.level}%</b>
          </div>
        ))}
      </section>
    ))}

    <h3>// tools &amp; technologies</h3>
    <p>{tools.join(" / ")}</p>
  </>
);

const ContactPanel = () => {
  // There is no backend, so the visitor's own email app sends the message.
  const compose = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const field = (name: string) => String(data.get(name)).trim();
    const body = `${field("message")}\n\n${field("name")}\n${field("email")}`;
    window.location.href =
      `mailto:${person.email}?subject=${encodeURIComponent(field("subject"))}&body=${encodeURIComponent(body)}`;
  };

  return (
    <>
      <SheetTitle className="ldp-title">LET'S WORK TOGETHER</SheetTitle>
      <SheetDescription className="ldp-lead">
        Have a project in mind or want to discuss opportunities? I'd love to hear from you.
      </SheetDescription>
      <a className="ldp-row" href={`mailto:${person.email}`}>
        <span>EMAIL</span>
        <b>{person.email}</b>
      </a>
      <a className="ldp-row" href={`tel:${person.phone.replace(/\s/g, "")}`}>
        <span>PHONE</span>
        <b>{person.phone}</b>
      </a>

      <h3>// send a message</h3>
      <form onSubmit={compose}>
        <label>
          Name
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Subject
          <input name="subject" required />
        </label>
        <label>
          Message
          <textarea name="message" rows={5} required />
        </label>
        <button type="submit">open in your email app</button>
      </form>
    </>
  );
};

const InfoPanels = ({ panel, onClose }: Props) => (
  <Sheet open={panel !== null} onOpenChange={(open) => !open && onClose()}>
    <SheetContent className="ldp w-full overflow-y-auto px-6 py-10 sm:max-w-[520px] sm:px-9">
      {panel === "about" && <AboutPanel />}
      {panel === "contact" && <ContactPanel />}
    </SheetContent>
  </Sheet>
);

export default InfoPanels;
