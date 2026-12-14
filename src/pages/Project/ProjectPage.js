import React, { useContext, useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Grid } from '@material-ui/core';
import { Link } from 'react-router-dom';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineHome } from "react-icons/ai";

import './ProjectPage.css';
import { SingleProject } from '../../components';
import { ThemeContext } from '../../contexts/ThemeContext';
import { fetchProjectsData } from '../../data/projectsData';  // Adjust the path as necessary
import { selectedProjects } from '../../data/selectedProjects';
import SelectedProjects from '../../components/Projects/SelectedProjects';
import { headerData } from '../../data/headerData';

function ProjectPage() {
    const [search, setSearch] = useState('');
    const [projectsData, setProjectsData] = useState(null);
    const { theme } = useContext(ThemeContext);

    useEffect(() => {
        const getProjectsData = async () => {
            const data = await fetchProjectsData();  // Fetch data when the component mounts
            setProjectsData(data);  // Set the fetched data to the state
        };

        getProjectsData();
    }, []);  // Empty dependency array ensures this runs only once when the component mounts

    const query = search.trim().toLowerCase();
    const highlights = selectedProjects.filter(project =>
        [project.title, project.description, project.organization].join(' ').toLowerCase().includes(query)
    );
    const filteredArticles = (projectsData || []).filter(project =>
        [project.projectName, project.projectDesc, ...project.tags].join(' ').toLowerCase().includes(query)
    );

    const useStyles = makeStyles((t) => ({
        search : {
            color: theme.tertiary, 
            width: '40%',
            height: '2.75rem',
            outline: 'none',
            border: 'none',
            borderRadius: '20px',
            padding: '0.95rem 1rem',
            fontFamily: "'Noto Sans TC', sans-serif",
            fontWeight: 500,
            fontSize: '0.9rem',  
            backgroundColor: theme.secondary, 
            boxShadow: theme.type === 'dark' ? 'inset 3px 3px 6px #ffffff10, inset -3px -3px 6px #00000060' : 'inset 3px 3px 6px #ffffffbd, inset -3px -3px 6px #00000030',
            "&::placeholder": {
                color: theme.tertiary80, 
            },
            [t.breakpoints.down('sm')]: {
                width:'350px',
            },
        },
        home: {
            color: theme.secondary,
            position: 'absolute',
            top: 25,
            left: 25,
            padding: '7px',
            borderRadius: '50%',
            boxSizing: 'content-box',
            fontSize: '2rem',
            cursor: 'pointer',
            boxShadow: theme.type === 'dark' ? '3px 3px 6px #ffffff40, -3px -3px 6px #00000050' : '3px 3px 6px #ffffff40, -3px -3px 6px #00000050',
            transition: 'all 0.3s ease-in-out',
            "&:hover": 
            {
                color: theme.tertiary,
                transform: 'scale(1.1)',
            },
            [t.breakpoints.down('sm')]: {
                fontSize: '1.8rem',
            },
        },
    }));

    const classes = useStyles();

    return (
        <div className="projectPage" style={{backgroundColor: theme.secondary}}>
            <Helmet>
                <title>{headerData.name} | Projects</title>
            </Helmet>
            <div className="projectPage-header" style={{backgroundColor:theme.primary}}>
                <Link to="/">
                        <AiOutlineHome className={classes.home}/>
                </Link>
                <h1 style={{color: theme.secondary}}>Projects</h1>
            </div>
           <div className="projectPage-container">
               <div className="projectPage-search">
                   <input type="search" aria-label="Search projects" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects" className={classes.search} />
               </div>
               {highlights.length > 0 && (
                   <section className="project-container">
                       <h2 className="projects-heading" style={{color: theme.primary}}>Selected projects</h2>
                       <SelectedProjects projects={highlights} />
                   </section>
               )}
               {filteredArticles.length > 0 && <section className="project-container">
                   <h2 className="projects-heading" style={{color: theme.primary}}>Public GitHub projects</h2>
                   <Grid className="project-grid" container direction="row" alignItems="center" justifyContent="center">
                        {filteredArticles.map(project => (
                            <SingleProject
                                theme={theme}
                                key={project.id}
                                id={project.id}
                                name={project.projectName}
                                desc={project.projectDesc}
                                tags={project.tags}
                                code={project.code}
                                demo={project.demo}
                                image={project.image} 
                            />
                        ))}
                   </Grid>
               </section>}
               {projectsData && query && !filteredArticles.length && !highlights.length && (
                   <p className="project-search-status" style={{color: theme.tertiary}} role="status">No matching projects.</p>
               )}
               {projectsData && !projectsData.length && !query && (
                   <a className="project-search-status" style={{color: theme.tertiary}}
                      href="https://github.com/charfimohamed?tab=repositories">Browse public repositories on GitHub</a>
               )}
           </div>    
        </div>
    )
}

export default ProjectPage
