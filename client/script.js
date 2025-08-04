// DOM Elements
const ideaInput = document.getElementById('ideaInput');
const voiceBtn = document.getElementById('voiceBtn');
const generateBtn = document.getElementById('generateBtn');
const voiceStatus = document.getElementById('voiceStatus');
const loadingSection = document.getElementById('loadingSection');
const resultSection = document.getElementById('resultSection');
const errorSection = document.getElementById('errorSection');
const newIdeaBtn = document.getElementById('newIdeaBtn');
const retryBtn = document.getElementById('retryBtn');
const exportBtn = document.getElementById('exportBtn');
const shareBtn = document.getElementById('shareBtn');

// Result elements
const projectName = document.getElementById('projectName');
const projectDescription = document.getElementById('projectDescription');
const featuresList = document.getElementById('featuresList');
const techStack = document.getElementById('techStack');
const roadmapList = document.getElementById('roadmapList');
const errorMessage = document.getElementById('errorMessage');

// Voice recognition setup
let recognition = null;
let isListening = false;

// Initialize voice recognition if supported
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    
    recognition.onstart = () => {
        isListening = true;
        voiceBtn.classList.add('listening');
        showVoiceStatus();
    };
    
    recognition.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript;
            } else {
                interimTranscript += transcript;
            }
        }
        
        if (finalTranscript) {
            ideaInput.value = finalTranscript;
        }
    };
    
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        stopListening();
        showError('Voice recognition failed. Please try typing instead.');
    };
    
    recognition.onend = () => {
        stopListening();
    };
} else {
    // Hide voice button if not supported
    voiceBtn.style.display = 'none';
}

// Event listeners
voiceBtn.addEventListener('click', toggleVoiceRecognition);
generateBtn.addEventListener('click', generateIdea);
newIdeaBtn.addEventListener('click', resetForm);
retryBtn.addEventListener('click', () => {
    hideError();
    generateIdea();
});
exportBtn.addEventListener('click', exportResults);
shareBtn.addEventListener('click', shareResults);

// Allow clicking anywhere to stop voice recognition when listening
document.addEventListener('click', (e) => {
    if (isListening && !voiceBtn.contains(e.target)) {
        stopListening();
    }
});

// Allow Enter+Ctrl to generate
ideaInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
        e.preventDefault();
        generateIdea();
    }
});

// Functions
function toggleVoiceRecognition() {
    if (!recognition) {
        showError('Voice recognition is not supported in your browser.');
        return;
    }
    
    if (isListening) {
        stopListening();
    } else {
        startListening();
    }
}

function startListening() {
    if (!recognition) return;
    
    try {
        recognition.start();
    } catch (error) {
        console.error('Error starting voice recognition:', error);
        showError('Could not start voice recognition. Please try again.');
    }
}

function stopListening() {
    if (!recognition) return;
    
    isListening = false;
    voiceBtn.classList.remove('listening');
    hideVoiceStatus();
    
    try {
        recognition.stop();
    } catch (error) {
        console.error('Error stopping voice recognition:', error);
    }
}

function showVoiceStatus() {
    voiceStatus.classList.remove('hidden');
}

function hideVoiceStatus() {
    voiceStatus.classList.add('hidden');
}

async function generateIdea() {
    const input = ideaInput.value.trim();
    
    if (!input) {
        showError('Please enter your idea or click the microphone to speak.');
        return;
    }
    
    hideAllSections();
    showLoading();
    
    try {
        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ input }),
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to generate idea');
        }
        
        const result = await response.json();
        displayResults(result);
        
    } catch (error) {
        console.error('Error generating idea:', error);
        hideLoading();
        showError(error.message || 'Something went wrong. Please try again.');
    }
}

function displayResults(result) {
    hideAllSections();
    
    // Set project name with typewriter effect
    const projectNameElement = projectName;
    const nameText = result.project_name || 'Your Project';
    projectNameElement.textContent = '';
    typeWriter(projectNameElement, nameText, 50);
    
    // Set description
    projectDescription.textContent = result.description || 'No description provided.';
    
    // Set features with staggered animation
    featuresList.innerHTML = '';
    if (result.features && Array.isArray(result.features)) {
        result.features.forEach((feature, index) => {
            setTimeout(() => {
                const li = document.createElement('li');
                li.textContent = feature;
                li.style.animation = `slideUp 0.5s ease ${index * 0.1}s both`;
                featuresList.appendChild(li);
            }, index * 100);
        });
    }
    
    // Set tech stack with staggered animation
    techStack.innerHTML = '';
    if (result.tech_stack && Array.isArray(result.tech_stack)) {
        result.tech_stack.forEach((tech, index) => {
            setTimeout(() => {
                const span = document.createElement('span');
                span.className = 'tech-tag';
                span.textContent = tech;
                span.style.animation = `slideUp 0.5s ease ${index * 0.05}s both`;
                techStack.appendChild(span);
            }, index * 50);
        });
    }
    
    // Set roadmap with staggered animation
    roadmapList.innerHTML = '';
    if (result.roadmap && Array.isArray(result.roadmap)) {
        result.roadmap.forEach((step, index) => {
            setTimeout(() => {
                const li = document.createElement('li');
                li.textContent = step;
                li.style.animation = `slideUp 0.5s ease ${index * 0.1}s both`;
                roadmapList.appendChild(li);
            }, index * 150);
        });
    }
    
    // Store result for export/share
    window.currentResult = result;
    
    showResults();
}

// Typewriter effect function
function typeWriter(element, text, speed = 100) {
    let i = 0;
    element.textContent = '';
    
    function type() {
        if (i < text.length) {
            element.textContent += text.charAt(i);
            i++;
            setTimeout(type, speed);
        }
    }
    
    type();
}

function resetForm() {
    ideaInput.value = '';
    ideaInput.focus();
    hideAllSections();
    window.currentResult = null;
}

function exportResults() {
    if (!window.currentResult) return;
    
    const result = window.currentResult;
    const text = `# ${result.project_name}

## Description
${result.description}

## Core Features
${result.features ? result.features.map(f => `• ${f}`).join('\n') : 'No features listed'}

## Suggested Tech Stack
${result.tech_stack ? result.tech_stack.join(', ') : 'No tech stack suggested'}

## Development Roadmap
${result.roadmap ? result.roadmap.map((step, i) => `${i + 1}. ${step}`).join('\n') : 'No roadmap provided'}

---
Generated by MindMeld - AI-Powered Idea Clarifier`;
    
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.project_name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_plan.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

async function shareResults() {
    if (!window.currentResult) return;
    
    const result = window.currentResult;
    const text = `Check out my project plan: "${result.project_name}" - ${result.description}`;
    
    if (navigator.share) {
        try {
            await navigator.share({
                title: result.project_name,
                text: text,
                url: window.location.href,
            });
        } catch (error) {
            console.log('Error sharing:', error);
            copyToClipboard(text);
        }
    } else {
        copyToClipboard(text);
    }
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showTemporaryMessage('Link copied to clipboard!');
    }).catch(() => {
        showTemporaryMessage('Could not copy to clipboard. Please copy the URL manually.');
    });
}

function showTemporaryMessage(message) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #28a745;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function hideAllSections() {
    loadingSection.classList.add('hidden');
    resultSection.classList.add('hidden');
    errorSection.classList.add('hidden');
}

function showLoading() {
    loadingSection.classList.remove('hidden');
    generateBtn.disabled = true;
}

function hideLoading() {
    loadingSection.classList.add('hidden');
    generateBtn.disabled = false;
}

function showResults() {
    resultSection.classList.remove('hidden');
    generateBtn.disabled = false;
    
    // Trigger card animations
    const cards = document.querySelectorAll('.result-card');
    cards.forEach((card, index) => {
        setTimeout(() => {
            card.style.opacity = '1';
        }, index * 100);
    });
}

function showError(message) {
    errorMessage.textContent = message;
    errorSection.classList.remove('hidden');
    generateBtn.disabled = false;
}

function hideError() {
    errorSection.classList.add('hidden');
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    ideaInput.focus();
    
    // Smooth scroll for navigation
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    let lastScrollY = window.scrollY;
    
    window.addEventListener('scroll', () => {
        const currentScrollY = window.scrollY;
        
        if (currentScrollY > 100) {
            navbar.style.background = 'rgba(249, 250, 254, 0.95)';
            navbar.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
        } else {
            navbar.style.background = 'rgba(249, 250, 254, 0.8)';
            navbar.style.boxShadow = 'none';
        }
        
        lastScrollY = currentScrollY;
    });
    
    // Add some example ideas as placeholder rotation
    const examples = [
        "I want to build an app that helps roommates manage chores without nagging each other",
        "Create a platform where people can share and discover local hiking trails",
        "Build a tool that automatically generates workout plans based on available equipment",
        "Make an app that helps parents track their kids' allowance and chores",
        "Design a service that connects neighbors for tool sharing and borrowing"
    ];
    
    let exampleIndex = 0;
    setInterval(() => {
        if (ideaInput.value === '' && !ideaInput.matches(':focus')) {
            ideaInput.placeholder = `Describe your idea in one sentence... (${examples[exampleIndex]})`;
            exampleIndex = (exampleIndex + 1) % examples.length;
        }
    }, 5000);
    
    // Add loading dots animation
    const loadingText = document.querySelector('.loading-text');
    if (loadingText) {
        let dotCount = 0;
        setInterval(() => {
            const dots = '.'.repeat((dotCount % 3) + 1);
            const typingDots = loadingText.querySelector('.typing-dots');
            if (typingDots) {
                typingDots.textContent = dots;
            }
            dotCount++;
        }, 500);
    }
});
