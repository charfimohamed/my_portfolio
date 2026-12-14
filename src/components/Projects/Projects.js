import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ThemeContext } from '../../contexts/ThemeContext';
import SelectedProjects from './SelectedProjects';

export default function Projects() {
    const { theme } = useContext(ThemeContext);
    return (
        <section id="projects" className="projects" style={{backgroundColor: theme.secondary, color: theme.tertiary}}>
            <h2 className="projects-heading" style={{color: theme.primary}}>Selected projects</h2>
            <SelectedProjects />
            <Link className="projects-view-all" to="/projects">Explore all projects</Link>
        </section>
    );
}
