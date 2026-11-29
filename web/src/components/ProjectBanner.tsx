import React from 'react';
import { Building2, Calendar, MapPin } from 'lucide-react';
import { Project } from '../types';
import { dateText, projectStatus } from '../lib/format';

interface ProjectBannerProps {
  projects: Project[];
  activeProject: Project | null;
  onChange: (projectId: string) => void;
}

export const ProjectBanner: React.FC<ProjectBannerProps> = ({
  projects,
  activeProject,
  onChange,
}) => {
  const status = activeProject ? projectStatus(activeProject) : null;
  const dateRange = activeProject
    ? activeProject.endDate
      ? `${dateText(activeProject.startDate)} – ${dateText(activeProject.endDate)}`
      : `Bắt đầu ${dateText(activeProject.startDate)}`
    : '';

  return (
    <section className="hero" aria-label="Dự án đang chọn">
      <div className="hero-main">
        <p className="hero-kicker">
          <Building2 size={16} /> DỰ ÁN ĐANG CHỌN
        </p>
        <div className="hero-title-row">
          <h2>{activeProject ? activeProject.name : 'Chưa chọn dự án'}</h2>
          {status && <span className={`proj-status ${status.cls}`}>{status.label}</span>}
        </div>
        <div className="hero-meta-line">
          {activeProject ? (
            <>
              {activeProject.place && (
                <span>
                  <MapPin size={14} /> {activeProject.place}
                </span>
              )}
              <span>
                <Calendar size={14} /> {dateRange}
              </span>
            </>
          ) : (
            <span>Chọn một dự án bên dưới để xem chi tiết</span>
          )}
        </div>
      </div>
      <div className="project-picker">
        <label htmlFor="active-project">{activeProject ? 'Đổi dự án' : 'Chọn dự án'}</label>
        <select
          id="active-project"
          value={activeProject?.id ?? ''}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">-- Chọn dự án --</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({projectStatus(p).label})
            </option>
          ))}
        </select>
      </div>
    </section>
  );
};
