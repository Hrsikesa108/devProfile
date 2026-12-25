import { badge } from "@/content/profile";
import { LANYARD } from "./assets";

/** Lanyard with an ID card, drawn in 582x1030 frame units. */
const Badge = ({ onHover }: { onHover: () => void }) => (
  <div className="badge pre">
    <img src={LANYARD} alt="" />
    <div className="card">
      <div className="card-title">
        {badge.title[0]}
        <br />
        {badge.title[1]}
      </div>
      <div className="yr">{badge.year}</div>
      <div className="role">{badge.role}</div>
      <div className="ph" style={{ backgroundImage: `url(${badge.photo})` }} />
      {badge.rows.map((row) => (
        <div className="row" key={row.label}>
          <span>{row.label}</span>
          <b>{row.value}</b>
        </div>
      ))}
    </div>
    <div className="hit" onPointerEnter={onHover} />
  </div>
);

export default Badge;
