import axios from 'axios';

const username = 'charfimohamed';
const apiEndpoint = `https://api.github.com/users/${username}/repos`;

function projectHomepage(value) {
    if (!value) return null;

    try {
        const url = new URL(value);
        if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) {
            return url.href;
        }
    } catch {
        // GitHub allows repository owners to enter an incomplete homepage URL.
    }
    return null;
}

function projectFromRepository(repo) {
    const branch = encodeURIComponent(repo.default_branch);
    return {
        id: repo.id,
        projectName: repo.name.replace(/_/g, ' '),
        projectDesc: repo.description || '',
        tags: repo.language ? [repo.language] : [],
        code: repo.html_url,
        demo: projectHomepage(repo.homepage),
        image: `https://raw.githubusercontent.com/${repo.full_name}/${branch}/project-image.svg`
    };
}

export async function fetchProjectsData() {
    const projects = [];
    let page = 1;

    try {
        while (true) {
            const { data, headers } = await axios.get(apiEndpoint, {
                params: { per_page: 100, page, sort: 'updated', direction: 'desc' },
                headers: { Accept: 'application/vnd.github+json' }
            });
            const visibleRepos = data.filter(repo => !repo.private && !repo.name.toLowerCase().includes('github'));
            projects.push(...visibleRepos.map(projectFromRepository));

            if (!(headers.link || '').includes('rel="next"')) break;
            page += 1;
        }
    } catch (error) {
        console.error('Could not load public GitHub projects:', error);
    }

    return projects;
}
