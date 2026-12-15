// The page is written in French. This file holds the English version, keyed by
// the data-i18n* attributes of index.html. French is read back from the page.
const en = {
    'skip': 'Skip to content',
    'meta.title': 'Antoine Delia - Cloud Automation & DevOps Lead',
    'meta.description': 'Antoine Delia, Cloud Automation & DevOps Lead at Airbus in Toulouse, France. Discover my career, my AWS, Python and Terraform skills, and my achievements.',
    'nav.label': 'Main navigation', 'lang.label': 'Language',
    'nav.about': 'About', 'nav.experience': 'Experience', 'nav.interests': 'Hobbies',

    'hero.hello': 'Hello, I’m',
    'hero.pitch': 'I build the cloud automation that teams rely on to ship.',
    'hero.alt': 'Portrait of Antoine Delia',
    'cta.linkedin': 'Contact me on LinkedIn',
    'cta.cv': 'Download my résumé',

    'about.title': 'I turn cloud automation into a standard that teams adopt.',
    'about.p1': 'I help companies turn the cloud into leverage: automated infrastructure that is more reliable, costs less and gives time back to teams.',
    'about.p2': 'At Airbus, I bridge business needs and technical execution, from strategy to production. Over <span id="years">8</span> years, from consulting to a large group, I learned to deliver fast, with solutions built to last.',

    'xp.airbus.5': 'A NetBox platform (ECS, RDS, Redis) that became the network source of truth, and reusable CI/CD pipelines adopted by several teams.',
    'xp.airbus.6': 'Technical lead of the team on automation, agentic AI and cloud infrastructure.',
    'xp.technofy.k1': 'daily users of an internal website',
    'xp.technofy.k2': 'time to find network information',
    'xp.technofy.k3': 'AWS certifications earned',
    'skills.title': 'Skills',
    'skills.ai.name': 'AI with Claude Code',
    'skills.ai': 'Agents that write, review and automate with me: I build them into the way I work and equip teams.',
    'skills.aws': 'Lambda, ECS, RDS, VPC, API Gateway, Step Functions',
    'skills.python': 'Tools, automation, testing',
    'skills.terraform': 'Along with Serverless Framework and CloudFormation',
    'skills.cicd': 'GitHub Actions, Jenkins',
    'skills.docker': 'Containerising applications',
    'skills.k8s': 'The basics, and keen to go further',
    'level.3': 'Daily', 'level.2': 'Regularly', 'level.1': 'Basics',

    'xp.title': 'Experience',
    'xp.airbus.when': 'Since 2023',
    'xp.airbus.impact': 'I made automation a standard across the Connectivity division.',
    'xp.airbus.k1': 'network devices with certificates renewed automatically',
    'xp.airbus.k2': 'saved per year: 160 fewer days of manual work',
    'xp.airbus.k3': 'costs on the Kubernetes cluster, without AWS extended support',
    'xp.airbus.v1': '1,270',
    'xp.airbus.v2': '~€128k',
    'xp.airbus.v3': '−60%',
    'xp.technofy.v2': '−80%',
    'xp.airbus.1': 'Set up the Automation organisation of the Connectivity division: scope, processes and technical standards.',
    'xp.airbus.2': 'Automated certificate renewal for 1,270 network devices: 160 days of manual tasks removed every year, about €128k saved.',
    'xp.airbus.3': 'Redesigned a critical workflow with an asynchronous architecture: a more resilient system, with 98% fewer incidents since.',
    'xp.airbus.4': 'Cut cloud costs without compromise: −60% on an upgraded Kubernetes cluster, −96% on RDS databases.',
    'xp.technofy.impact': 'I built tools that hundreds of people use every day.',
    'xp.technofy.1': 'An internal website exposing the company’s IP information: 80% time saved, more than 600 users every day.',
    'xp.technofy.2': 'A Python command-line tool for HashiCorp Vault that reduces manual errors on secrets.',
    'xp.technofy.3': 'OAuth 2.0 authentication for the main API, for safer access to secured APIs.',
    'xp.technofy.4': 'A public webinar on serverless and an AWS Immersion Day presented.',
    'xp.slow.what': 'Junior Developer',
    'xp.slow.impact': 'I led the complete rebuild of a business application, in my first job.',
    'xp.slow.1': 'An ASP extranet rebuilt with Angular 8 and ASP.NET Web API, with Material Design.',
    'xp.slow.2': 'An ASP.NET Core authentication service based on the JWT standard.',
    'xp.slow.3': 'Documentation and training to support the users.',

    'edu.title': 'Education and achievements',
    'edu.immersion': 'Hosted an AWS Immersion Day',
    'edu.immersion.d': 'A workshop on the core principles of AWS.',
    'edu.webinar': 'Webinar on serverless in AWS',
    'edu.webinar.d': 'Watch the video on YouTube (in French)',
    'edu.certs': 'Three AWS certifications',
    'edu.degree': 'Engineering degree in software development',
    'edu.toeic.d': 'Gold certificate',
    'edu.app.d': 'An Android app downloaded more than 20,000 times.',
    'edu.app.link': 'See it on the Play Store',

    'fun.title': 'Hobbies',
    'run.title': 'Running', 'run.distance': '2 × 42.195',
    'run.text': 'Two marathons finished. Same rule as in production: preparation makes the difference at kilometre thirty.',
    'games.title': 'Video games',
    'games.text': 'Worlds you explore without a map, and bosses you retry twenty times. If you know what this bench is for, we’ll get along.',
    'games.alt': 'A small masked character resting on a bench in a cave',
    'games.rest': 'Rest on the bench', 'games.greet': 'Greet the visitor',
    'jp.title': 'Japanese',
    'jp.text': 'I’m learning Japanese: two alphabets, thousands of kanji, and the joy of being a beginner again.',
    'jp.pick': 'Pick a word',
    'cv.hobbies': 'Running (two marathons), video games, Japanese, films, theatre (seven years), HomeLab.',
    'also.title': 'And also',
    'also.cinema': '<b>Films and music</b> always a film to discover, always an album playing.',
    'also.theatre': '<b>Theatre</b> seven years on stage, useful in every presentation.',
    'also.homelab': '<b>HomeLab</b> my infrastructure at home, where I’m allowed to break everything.',
    'also.blogs': '<b>Writing</b> <a href="https://cloud.antoinedelia.fr/">The Cloud Optimist</a> for the cloud, <a href="https://blog.antoinedelia.fr">a personal blog</a> for the rest.',

    'contact.title': 'Shall we talk?',
    'contact.text': 'A project, a role, a question about automation or a tip for the next marathon: write to me on LinkedIn.',
};

// Attribute holding the key -> what it translates
const targets = { i18n: 'innerHTML', i18nLabel: 'aria-label', i18nTitle: 'title', i18nAlt: 'alt' };
const description = document.querySelector('meta[name=description]');
const fr = { 'meta.title': document.title, 'meta.description': description.content };

function each(callback) {
    for (const [data, target] of Object.entries(targets)) {
        const attribute = 'data-' + data.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
        for (const el of document.querySelectorAll(`[${attribute}]`)) callback(el, el.getAttribute(attribute), target);
    }
}
each((el, key, target) => { fr[key] = target === 'innerHTML' ? el.innerHTML : el.getAttribute(target); });

export let lang = 'fr';

export function setLang(next) {
    lang = next === 'en' ? 'en' : 'fr';
    const texts = lang === 'en' ? en : fr;
    document.documentElement.lang = lang;
    document.title = texts['meta.title'];
    description.content = texts['meta.description'];
    each((el, key, target) => {
        const text = texts[key] ?? fr[key];
        if (target === 'innerHTML') el.innerHTML = text;
        else el.setAttribute(target, text);
    });
}
