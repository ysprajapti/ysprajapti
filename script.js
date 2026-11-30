// Mobile Menu Toggle
const menuBtn = document.querySelector('.menu-btn');
const navLinks = document.querySelector('.nav-links');

if (menuBtn && navLinks) {
    const setMenuState = (open) => {
        navLinks.classList.toggle('active', open);
        menuBtn.setAttribute('aria-expanded', String(open));

        const icon = menuBtn.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-bars', !open);
            icon.classList.toggle('fa-times', open);
        }
    };

    menuBtn.addEventListener('click', () => {
        setMenuState(!navLinks.classList.contains('active'));
    });

    // Close the menu when a link is chosen, or on Escape.
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', () => setMenuState(false));
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && navLinks.classList.contains('active')) {
            setMenuState(false);
            menuBtn.focus();
        }
    });
}

// Scroll Intersection Observer for Animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px"
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
        }
    });
}, observerOptions);

document.querySelectorAll('.fade-in').forEach(el => {
    observer.observe(el);
});

document.querySelectorAll('.section-title').forEach(el => {
    el.classList.add('fade-in');
    observer.observe(el);
});

// Dynamic Typing Effect (home page only)
const texts = [
    ".NET Developer",
    "Solution Architect",
    "Full Stack Engineer",
    "Backend Specialist"
];
let count = 0;
let index = 0;
let currentText = "";
let letter = "";
let isDeleting = false;
let typeSpeed = 100;

function type() {
    const typingElement = document.querySelector('.typing-text .text');
    if (!typingElement) return;

    if (count >= texts.length) {
        count = 0;
    }
    currentText = texts[count];

    if (isDeleting) {
        letter = currentText.slice(0, --index);
        typeSpeed = 40;
    } else {
        letter = currentText.slice(0, ++index);
        typeSpeed = 100;
    }

    typingElement.textContent = letter;

    if (!isDeleting && letter.length === currentText.length) {
        isDeleting = true;
        typeSpeed = 2200; // Pause at full word
    } else if (isDeleting && letter.length === 0) {
        isDeleting = false;
        count++;
        typeSpeed = 400; // Pause before typing next word
    }

    setTimeout(type, typeSpeed);
}

document.addEventListener('DOMContentLoaded', type);

// Theme Toggle — the class lives on <html> so it can be applied before first
// paint by the inline snippet in <head>, which removes the dark-mode flash.
const themeBtn = document.getElementById('theme-toggle');
const root = document.documentElement;

if (themeBtn) {
    const themeIcon = themeBtn.querySelector('i');

    const applyTheme = (dark) => {
        root.classList.toggle('dark-mode', dark);
        if (themeIcon) {
            themeIcon.classList.toggle('fa-sun', dark);
            themeIcon.classList.toggle('fa-moon', !dark);
        }
        themeBtn.setAttribute('aria-pressed', String(dark));
        themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
        try {
            localStorage.setItem('theme', dark ? 'dark' : 'light');
        } catch (error) { /* storage disabled */ }
    };

    let savedTheme = 'light';
    try {
        savedTheme = localStorage.getItem('theme') || 'light';
    } catch (error) { /* storage disabled */ }

    applyTheme(savedTheme === 'dark');

    themeBtn.addEventListener('click', () => {
        applyTheme(!root.classList.contains('dark-mode'));
    });
}

// Scroll Spy for Active Navigation Link
const sections = document.querySelectorAll('section, header');
const navLi = document.querySelectorAll('.nav-links a');

window.addEventListener('scroll', () => {
    let current = '';
    const offset = 120;

    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        if (window.pageYOffset >= (sectionTop - offset)) {
            current = section.getAttribute('id') || '';
        }
    });

    navLi.forEach(a => {
        const href = a.getAttribute('href') || '';
        const isBlogLink = href.includes('blog.html');
        a.classList.remove('active');

        if (isBlogLink && /blog\.html|posts\//.test(location.pathname + location.search)) {
            a.classList.add('active');
        } else if (current && href.includes(`#${current}`)) {
            a.classList.add('active');
        }
    });
});

// Trigger scroll check on initial load
window.dispatchEvent(new Event('scroll'));
