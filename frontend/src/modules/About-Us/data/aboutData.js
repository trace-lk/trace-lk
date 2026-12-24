import { PILLARS_DATA } from '../../../common/data/pillarsData';

export { PILLARS_DATA };

export const NAV_LINKS = [
  { label: 'Home', href: 'https://tracesrilanka.lk/home', active: false },
  { label: 'About', href: '#about', active: true },
  { label: 'Projects', href: 'https://www.traceprojects.org.lk/projects', active: false },
  {
    label: 'Innovation Academy',
    href: 'https://www.traceprojects.org.lk/innovation-academy',
    active: false,
  },
  { label: 'Events', href: 'https://www.traceprojects.org.lk/events', active: false },
  { label: 'Spaces', href: 'https://www.traceprojects.org.lk/spaces', active: false },
  { label: 'Community', href: 'https://www.traceprojects.org.lk/community', active: false },
  { label: 'Blog', href: 'https://tracesrilanka.lk/blog', active: false },
];

export const HERO_DATA = {
  eyebrow: 'TRACE SRI LANKA • EST. 2013',
  title: 'Establishing Sri Lanka as a leading hub for technology and innovation in the region',
  lead: "TRACE is committed to advancing Sri Lanka's technology and innovation ecosystem by creating a dynamic environment that enables and empowers innovation, creativity, and next-gen products and services.",
  description:
    'Established in 2013 by a group of Sri Lankan tech pioneers in partnership  of Sri Lanka, TRACE is the nucleus of a wider innovation ecosystem connecting a plethora of stakeholders including the government, entrepreneurs, universities, private sector organizations, international bodies, and investors.',
  imageBadge: 'MARADANA, COLOMBO 10',
  imageCaption: 'TRACE Expert City',
  image: '/about-us/hero.jpeg',
};

export const STORY_DATA = {
  eyebrow: '01 / OUR PURPOSE',
  title: 'The catalyst and cornerstone of Sri Lanka’s technology renaissance',
  lead: 'TRACE exists to be the catalyst and cornerstone of Sri Lanka’s technology and innovation renaissance. Since its inception in 2013, born from the vision of pioneering Sri Lankan tech entrepreneurs in partnership with the Government of Sri Lanka, TRACE has transformed from a revitalized heritage site into a vibrant, nation-wide innovation ecosystem.',
  body: 'Our purpose is to create and sustain a dynamic environment that empowers creativity, fosters next-generation technologies, and accelerates groundbreaking products and services that will shape the future of Sri Lanka and beyond. We are committed to bridging diverse stakeholders — from visionary entrepreneurs and academic institutions to government bodies, private enterprises, international collaborators, and investors — uniting them in a shared mission to ignite innovation and entrepreneurship across the island.',
  callout:
    'TRACE is more than a place; it is the nucleus of a transformative movement that nurtures talent, drives collaboration, and cultivates an enduring legacy of technological advancement and inclusive economic growth. Through unwavering dedication, we aspire to empower Sri Lanka to become a global beacon of innovation and creativity.',
};

export const IMPACT_DATA = {
  eyebrow: '03 / HERITAGE TRANSFORMED',
  title: "Empowering Sri Lanka's Innovation Ecosystem",
  stats: [
    { value: '2013', label: 'Established' },
    { value: '$7M', label: 'Investment' },
    { value: '30,000', label: 'Sq. Ft. Workspace' },
  ],
  description:
    "TRACE Expert City represents a remarkable transformation of Colombo's colonial-era Tripoli Market Square into a thriving technology hub. Established in 2013 with a $7 million investment, this nonprofit initiative successfully converted 13 British-built warehouse bays into 30,000 square feet of modern workspace. Located strategically in Maradana near transport links and universities, TRACE now hosts leading organizations like CodeGen and the London Stock Exchange Group, demonstrating how heritage architecture can be reimagined to foster local innovation and combat brain drain.",
  ctaLabel: 'Our Programs',
};

const aroshaBrouwer = {
  name: 'Arosha Brouwer',
  role: 'Chief Impact Officer for TrueTribe',
  image: '/about-us/team/arosha-brouwer.jpg',
  initials: 'AB',
  hasLinkedIn: true,
  linkedinUrl: 'https://www.linkedin.com/in/aroshabrouwer/',
};

const sivarajahRamanathan = {
  name: 'Sivarajah Ramanathan',
  role: 'Former Mission Director at Startup TN',
  image: '/about-us/team/sivarajah-ramanathan.png',
  initials: 'SR',
  hasLinkedIn: true,
  linkedinUrl: 'https://www.linkedin.com/in/sivarajahr/',
};

const geethaTharmaratnam = {
  name: 'Geetha Tharmaratnam',
  image: '/about-us/team/geetha-tharmaratnam.jpeg',
  initials: 'GT',
  hasLinkedIn: true,
  linkedinUrl: 'https://www.linkedin.com/in/geetha-tharmaratnam/',
};

export const GOVERNANCE_GROUPS = [
  {
    id: 'board-of-founders',
    title: 'Founders',
    members: [
      {
        name: 'Dr. Ajith Pasqual',
        role: 'Director/Enterprise at University of Moratuwa',
        image: '/about-us/team/ajith-pasqual.jpg',
        initials: 'AP',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/ajith-pasqual',
      },
      {
        name: 'Dr. Harsha Subasinghe',
        role: 'President and CEO at Codegen',
        image: '/about-us/team/harsha-subasinghe.jpg',
        initials: 'HS',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/harsha-subasinghe-9898866b/',
      },
      {
        name: 'Kusal Subasinghe',
        role: 'President - Legal & Operations at Codegen',
        image: '/about-us/team/kusal-subasinghe.jpg',
        initials: 'KS',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/kusal-subasinghe-0388698/',
      },
      {
        name: 'Kushan Kodituwakku',
        role: 'Managing Director at OREL Corporation',
        image: '/about-us/team/kushan-kodituwakku.jpg',
        initials: 'KK',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/kushan-kodituwakku-44b25295/',
      },
      {
        name: 'Mangala Karunaratne',
        role: 'Founder and Board Member at Calcey',
        image: '/about-us/team/mangala-karunaratne.jpg',
        initials: 'MK',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/mangala/',
      },
      {
        name: 'Mano Sekaram',
        role: 'Founder and Chairman at 99x Sri Lanka and Asia',
        image: '/about-us/team/mano-sekaram.jpg',
        initials: 'MS',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/manosekaram/',
      },
      {
        name: 'Dr. Prasad Samarasinghe',
        role: 'Director at Hatton National Bank PLC',
        image: '/about-us/team/prasad-samarasinghe.jpg',
        initials: 'PS',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/prasad-samarasinghe/',
      },
      {
        name: 'Eng. Ranjith Rubasinghe',
        role: 'Council Member at Open University of Sri Lanka',
        image: '/about-us/team/ranjith-rubasinghe.jpg',
        initials: 'RR',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/ranjith-ganganath-rubasinghe-2a37b915/',
      },
      {
        name: 'Dr. Sankalpa Gamwarige',
        role: 'Managing Director and Senior Leader at Nagarro',
        image: '/about-us/team/sankalpa-gamwarige.jpg',
        initials: 'SG',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/sankalpa-gamwarige-35a58b8/',
      },
      {
        name: 'Stephan Joachim',
        role: 'Fashion Designer',
        image: '/about-us/team/stephan-joachim.jpg',
        initials: 'SJ',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/stefan-joachim-4438932bb/',
      },
      {
        name: 'Thisara Thanapathy',
        role: 'Architect',
        image: '/about-us/team/thisara-thanapathy.jpg',
        initials: 'TT',
        hasLinkedIn: false,
      },
    ],
  },
  {
    id: 'global-innovation-ambassadors',
    title: 'Global Innovation Ambassadors',
    members: [
      {
        name: 'Dr. Bandula Wijay',
        country: 'USA',
        image: '/about-us/team/bandula-wijay.jpeg',
        initials: 'BW',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/bandula-wijay-phd-dsc-b7581224/',
      },
      { ...aroshaBrouwer, country: 'Netherlands' },
      { ...geethaTharmaratnam, country: 'United Kingdom' },
      { ...sivarajahRamanathan, country: 'India' },
      {
        name: 'Sojan Prajapati',
        country: 'Nepal',
        image: '/about-us/team/sojan-prajapati.jpeg',
        initials: 'SP',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/sojan-prajapati/',
      },
    ],
  },
  {
    id: 'board-council',
    title: 'Council Members',
    members: [
      {
        name: 'Kusal Subasinghe',
        role: 'President at TRACE - Sri Lanka/President - Legal & Operations at Codegen',
        image: '/about-us/team/kusal-subasinghe.jpg',
        initials: 'KS',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/kusal-subasinghe-0388698/',
      },
      {
        name: 'Sankalpa Gamwarige',
        role: 'Senior Vice President at TRACE - Sri Lanka/Managing Director and Senior Leader at Nagarro',
        image: '/about-us/team/sankalpa-gamwarige.jpg',
        initials: 'SG',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/sankalpa-gamwarige-35a58b8/',
      },
      {
        name: 'Heminda Jayaweera',
        role: 'Vice President/Executive Director at TRACE - Sri Lanka',
        image: '/about-us/team/heminda-jayaweera.jpg',
        initials: 'HJ',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/heminda/',
      },
      {
        name: 'Dhamitha Jayasinghe',
        role: 'Vice President at TRACE - Sri Lanka/Chief People Officer at 99x',
        image: '/about-us/team/dhamitha-jayasinghe.jpg',
        initials: 'DJ',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/damitha-jayasinghe-2245b2228/?originalSubdomain=lk',
      },
      {
        name: 'Dr. Ajith Pasqual',
        role: 'Director/Enterprise at University of Moratuwa',
        image: '/about-us/team/ajith-pasqual.jpg',
        initials: 'AP',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/ajith-pasqual/',
      },
      aroshaBrouwer,
      {
        name: 'Clautilda Arockiam',
        role: 'Head of Marketing & Strategy - Global Sports & Fashion at Henkel',
        image: '/about-us/team/clautilda-arockiam.jpg',
        initials: 'CA',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/clautilda-arockiam-9103009/',
      },
      {
        name: 'Dhammika Marasinghe',
        role: 'Technical Lead at 99x',
        image: '/about-us/team/dhammika-marasinghe.jpg',
        initials: 'DM',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/dhammikamarasinghe/?originalSubdomain=lk',
      },
      {
        name: 'Mohamed Shirazi',
        role: 'Vice President - Infrastructure Development at CodeGen',
        image: '/about-us/team/mohamed-shirazi.jpg',
        initials: 'MS',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/mnmshirazi/',
      },
      {
        name: 'Praveena Joseph De Saram',
        role: 'Managing Director at The Shiranee Joseph de Saram Foundation',
        image: '/about-us/team/praveena-joseph-de-saram.jpg',
        initials: 'PJ',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/praveenajds/',
      },
      {
        name: 'Rajendra Theagarajah',
        role: 'Chairman First Capital Holdings PLC',
        image: '/about-us/team/rajendra-theagarajah.jpg',
        initials: 'RT',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/rajendra-theagarajah-22900855/',
      },
      {
        name: 'Roshan Fernando',
        role: 'Head of Services - HNB PLC at Hatton National Bank PLC',
        image: '/about-us/team/roshan-fernando.jpg',
        initials: 'RF',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/roshanfernando/',
      },
      geethaTharmaratnam,
      sivarajahRamanathan,
    ],
  },
  {
    id: 'operations-team',
    title: 'Corporate Office Staffs',
    members: [
      {
        name: 'Heminda Jayaweera',
        role: 'Executive Director',
        image: '/about-us/team/heminda-jayaweera.jpg',
        initials: 'HJ',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/heminda/',
      },
      {
        name: 'Manodya Nabadawewa',
        role: 'Head of Projects and Innovations',
        image: '/about-us/team/manodya-nabadawewa.jpeg',
        initials: 'MN',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/manodyanabadawewa/',
      },
      {
        name: 'Eresh Chathuranga',
        role: 'Senior Manager - Operation',
        image: '/about-us/team/eresh-chathuranga.jpeg',
        initials: 'EC',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/eresh-chathuranga-1b391310a/',
      },
      {
        name: 'Thihara Mallikaratchy',
        role: 'Associate Manager',
        image: '/about-us/team/thihara-mallikaratchy.jpeg',
        initials: 'TM',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/thiharam/',
      },
      {
        name: 'Neranjana Rashmi',
        role: 'Senior Executive, Projects and Innovation',
        image: '/about-us/team/neranjana-rashmi.jpeg',
        initials: 'NR',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/neranjana-rashmi',
      },
      {
        name: 'Sandunika Palindi',
        role: 'Finance Executive',
        image: '/about-us/team/sandunika-palindi.jpeg',
        initials: 'SP',
        hasLinkedIn: false,
      },
      {
        name: 'Noora Navavi',
        role: 'Executive Innovation Management',
        image: '/about-us/team/noora-navavi.jpeg',
        initials: 'NN',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/noora-navavi/',
      },
      {
        name: 'Sheron Deeshan',
        role: 'Project Coordinator',
        image: '/about-us/team/sheron-deeshan.jpeg',
        initials: 'SD',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/sheron-deeshan/',
      },
      {
        name: 'Asal Handapangoda',
        role: 'Project Coordinator',
        image: '/about-us/team/asal-handapangoda.jpeg',
        initials: 'AH',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/asal-handapangoda/',
      },
    ],
  },
  {
    id: 'interns',
    title: 'Interns (5)',
    members: [
      {
        name: 'Gamitha Rathnayaka',
        role: '',
        image: '/about-us/team/gamitha-chiranga.jpg',
        initials: 'GR',
        hasLinkedIn: false,
      },
      {
        name: 'Sachini Nisansala',
        role: '',
        image: '/about-us/team/sachini-nisansala.jpeg',
        initials: 'SN',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/sachini-thennakoon-6b5277320/',
      },
      {
        name: 'Induwara Rathnayake',
        role: '',
        image: '/about-us/team/induwara-rathnayake.jpeg',
        initials: 'IR',
        hasLinkedIn: false,
      },
      {
        name: 'Achini Inushika',
        role: '',
        image: '/about-us/team/achini-inushika.jpeg',
        initials: 'AI',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/achini-jayarathne-598167337/',
      },
      {
        name: 'Dinusha Lakmali',
        role: '',
        image: '/about-us/team/dinusha-lakmali.jpeg',
        initials: 'DL',
        hasLinkedIn: true,
        linkedinUrl: 'https://www.linkedin.com/in/dinusha-lakmali-769829334/',
      },
    ],
  },
];

export const FOOTER_ABOUT_LINKS = [
  { label: 'About TRACE', href: '#about' },
  { label: 'Our Purpose', href: '#story' },
  { label: PILLARS_DATA.title, href: '#pillars' },
  { label: 'Heritage Transformed', href: '#ecosystem' },
  { label: 'Our Core Team', href: '#governance' },
];

export const FOOTER_CONTACT = {
  organization: 'TRACE Expert City',
  addressLine1: 'Maradana,',
  addressLine2: 'Colombo 10.',
  phone: '+94 70 670 6791',
  email: 'connect@trace.lk',
};

