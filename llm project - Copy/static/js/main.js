document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('generate-form');
    const resultsSection = document.getElementById('results-section');
    const projectsContainer = document.getElementById('projects-container');
    const generateBtn = document.getElementById('generate-btn');
    const btnText = generateBtn.querySelector('.btn-text');
    const loader = generateBtn.querySelector('.loader');

    const courseSelect = document.getElementById('course');
    const branchSelect = document.getElementById('branch');

    const courseBranchMap = {
        "B.Tech": ["Computer Science (CSE)", "Artificial Intelligence & Machine Learning ", "Artificial Intelligence & Data Science", "Cyber Security", "Information Technology (IT)", "Electronics & Communication (ECE)", "Electrical & Electronics (EEE)", "Mechanical Engineering", "Civil Engineering"],
        "M.Tech": ["Computer Science (CSE)", "Artificial Intelligence", "Cyber Security", "Data Science", "VLSI Design", "Structural Engineering"],
        "BCA": ["General", "Cloud Computing", "AI & Data Science", "Cyber Security"],
        "MCA": ["General", "Software Engineering", "AI & Data Science", "Cloud Computing", "Information Security"],
        "B.Sc": ["Computer Science", "Information Technology", "Mathematics", "Physics", "Chemistry", "Electronics"],
        "BA": ["English", "Economics", "History", "Political Science", "Psychology"],
        "B.Com": ["General", "Computers", "Taxation", "Finance"],
        "MBA": ["Marketing", "Finance", "HR", "Operations", "Business Analytics", "IT"],
        "Diploma": ["CSE", "IT", "ECE", "EEE", "Mechanical", "Civil"]
    };

    if (courseSelect && branchSelect) {
        courseSelect.addEventListener('change', () => {
            const selectedCourse = courseSelect.value;
            const branches = courseBranchMap[selectedCourse] || [];

            // Clear existing options
            branchSelect.innerHTML = '<option value="" disabled selected>Select Branch</option>';

            // Populate branch options
            branches.forEach(branch => {
                const option = document.createElement('option');
                option.value = branch;
                option.textContent = branch;
                branchSelect.appendChild(option);
            });
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Get form data
            const course = courseSelect.value;
            const branch = branchSelect.value;
            const level = document.getElementById('level').value;

            if (!branch) {
                alert("Please select a branch.");
                return;
            }

            // UI Loading state
            btnText.textContent = 'Generating...';
            loader.classList.remove('hidden');
            generateBtn.disabled = true;
            resultsSection.classList.add('hidden');

            try {
                const response = await fetch('/generate', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ course, branch, level }),
                });

                const rawData = await response.json();

                if (!response.ok) {
                    throw new Error(rawData.error || 'Failed to generate project ideas');
                }

                // Ensure data is an array
                const data = Array.isArray(rawData) ? rawData : [rawData];

                // Clear previously generated projects
                projectsContainer.innerHTML = '';

                data.forEach(project => {
                    const card = document.createElement('div');
                    card.className = 'result-card glass-panel fade-in';

                    // Create tech list items
                    let techListHtml = '';
                    if (project.technologies && Array.isArray(project.technologies)) {
                        project.technologies.forEach(tech => {
                            techListHtml += `<li>${tech}</li>`;
                        });
                    }

                    card.innerHTML = `
                        <div class="result-header">
                            <h3 class="project-title">${project.title || 'Untitled Project'}</h3>
                            <span class="badge">${level}</span>
                        </div>
                        <div class="result-body">
                            <div class="result-block">
                                <h4>Description</h4>
                                <p>${project.description || 'No description provided.'}</p>
                            </div>
                            <div class="result-row">
                                <div class="result-block flex-1">
                                    <h4>Technologies Required</h4>
                                    <ul class="tech-list">
                                        ${techListHtml}
                                    </ul>
                                </div>
                                <div class="result-block flex-1">
                                    <h4>Why This Project?</h4>
                                    <p>${project.reasoning || 'No reasoning provided.'}</p>
                                </div>
                            </div>
                        </div>
                    `;
                    projectsContainer.appendChild(card);
                });

                // Show results
                resultsSection.classList.remove('hidden');

            } catch (error) {
                alert(`Error: ${error.message}`);
            } finally {
                // Restore UI state
                btnText.textContent = 'Generate Project Idea';
                loader.classList.add('hidden');
                generateBtn.disabled = false;
            }
        });
    }
});
