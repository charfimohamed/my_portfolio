import React, { useContext } from 'react';
import { ThemeContext } from '../../contexts/ThemeContext';
import { selectedProjects } from '../../data/selectedProjects';
import './Projects.css';

export default function SelectedProjects({ projects = selectedProjects }) {
    const { theme } = useContext(ThemeContext);
    return (
        <div className="selected-projects-grid">
            {projects.map(project => (
                <article key={project.title} className="selected-project" style={{backgroundColor: theme.primary30, color: theme.tertiary}}>
                    <p className="selected-project-organization" style={{color: theme.tertiary80}}>{project.organization}</p>
                    <h3>{project.title}</h3>
                    <p className="selected-project-description">{project.description}</p>
                    {project.url && <a href={project.url} target="_blank" rel="noreferrer">{project.linkText}</a>}
                </article>
            ))}
        </div>
    );
}
