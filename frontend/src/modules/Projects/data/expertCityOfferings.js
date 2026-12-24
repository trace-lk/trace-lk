import bay06 from '../assets/expert-city/bay-06.webp';
import bay07 from '../assets/expert-city/bay-07.jpg';
import bay09 from '../assets/expert-city/bay-09.webp';
import bay12 from '../assets/expert-city/bay-12.webp';
import bayX from '../assets/expert-city/bay-x.webp';
import ceylonZest from '../assets/expert-city/ceylon-zest.jpg';
import codegen from '../assets/expert-city/codegen.jpeg';
import containerHub from '../assets/expert-city/container-hub.jpg';
import goodLifeX from '../assets/expert-city/good-life-x.jpg';
import greenSpace from '../assets/expert-city/green-space.jpg';
import greenhouse from '../assets/expert-city/greenhouse.jpg';
import iSpace from '../assets/expert-city/i-space.jpg';
import ideaStudio from '../assets/expert-city/idea-studio.jpg';
import jendo from '../assets/expert-city/jendo.jpeg';
import loveCafe from '../assets/expert-city/love-cafe.jpg';
import neoVentures from '../assets/expert-city/neo-ventures.webp';
import outdoor from '../assets/expert-city/outdoor.jpg';
import parkWalkthrough from '../assets/expert-city/park-walkthrough.jpg';
import promotions from '../assets/expert-city/promotions.jpg';
import seminarHall from '../assets/expert-city/seminar-hall.webp';
import thirdPlaceSeating from '../assets/expert-city/third-place-seating.jpg';
import thirdPlace from '../assets/expert-city/third-place.jpg';
import vega from '../assets/expert-city/vega.jpg';
import virtualOffice from '../assets/expert-city/virtual-office.jpg';

export const expertCityOfferings = [
  {
    id: 'technology-innovation-and-research',
    title: 'Technology, Innovation & Research Centers',
    summary: 'Explore electric vehicles, health tech and agriculture',
    accent: 'blue',
    icon: 'Microscope',
    items: [
      { name: 'CodeGen', image: codegen, description: 'World-class software development from Sri Lanka.', href: 'https://codegen.co.uk/en' },
      { name: 'AI-Grow Research Greenhouse', image: greenhouse, description: 'Futuristic agricultural systems.', href: 'https://aigrow.lk/' },
      { name: 'Vega', image: vega, description: 'Electric vehicles designed and engineered in Sri Lanka.', href: 'https://www.vega.lk/' },
      { name: 'Jendo', image: jendo, description: 'Center for excellence in biomedical engineering.', href: 'https://jendo.health/' },
      { name: 'Neo Ventures', image: neoVentures, description: 'National innovation accelerator.', href: 'https://neoventures.lk/' },
      {
        name: 'Expert City Facility Management Operations',
        image: '/about-us/hero.jpeg',
        description: 'An industry visit focused on the day-to-day operation of Expert City.',
        href: 'https://tracesrilanka.lk/industryvisit',
      },
      {
        name: 'TRACE Park Walkthrough',
        image: parkWalkthrough,
        description: 'A walk through the Expert City campus and its facilities.',
        href: 'https://tracesrilanka.lk/industryvisit',
      },
    ],
  },
  {
    id: 'event-workshop-and-meeting-spaces',
    title: 'Events & Workshops',
    summary: 'Indoor venues, outdoor spaces and studios',
    accent: 'violet',
    icon: 'Users',
    items: [
      { name: 'Outdoor Space', image: outdoor, description: 'Open-air space for events and gatherings at Expert City.', href: '/spaces' },
      { name: 'Bay 07', image: bay07, description: 'An indoor venue for conferences, workshops and larger events.', href: '/spaces' },
      { name: 'Green Space', image: greenSpace, description: 'An outdoor setting for group activities and gatherings.', href: '/spaces' },
      { name: 'Creator Space', image: seminarHall, description: 'A flexible setting for creative workshops and small events.', href: '/spaces' },
      { name: 'I Space', image: iSpace, description: 'A shared venue for events, meetings and collaborative work.', href: '/spaces' },
      { name: 'Neo Hub', image: neoVentures, description: 'A space for meetings and workshops.' },
      { name: 'The Third Place Lobby', image: thirdPlace, description: 'A shared lobby for informal meetings and small gatherings.', href: '/spaces' },
      { name: 'Idea Studio', image: ideaStudio, description: 'A studio for team discussions, workshops and idea development.', href: '/spaces' },
    ],
  },
  {
    id: 'incubators-and-accelerators',
    title: 'Accelerators & Incubators',
    summary: 'Startup support from Neo Ventures and Good Life X',
    accent: 'rose',
    icon: 'Rocket',
    items: [
      { name: 'Neo Ventures', image: neoVentures, description: 'A national innovation accelerator for startup founders.', href: 'https://neoventures.lk/' },
      { name: 'Good Life X', image: goodLifeX, description: 'A startup accelerator at Expert City.', href: 'https://www.goodlifex.com/' },
    ],
  },
  {
    id: 'private-offices',
    title: 'Private Office Spaces',
    summary: 'Dedicated workspaces for your team',
    accent: 'indigo',
    icon: 'Briefcase',
    items: [
      { name: 'Bay X', image: bayX, description: 'Managed private office space at Expert City.' },
      { name: 'Bay 12', image: bay12, description: 'Managed private offices for teams at Expert City.' },
      { name: 'Connects Boxes', image: containerHub, description: 'Private office units at the Expert City Connects Boxes.' },
    ],
  },
  {
    id: 'coworking-and-virtual-address',
    title: 'Co-working Seats & Virtual Address',
    summary: 'Flexible desks and a business address',
    accent: 'teal',
    icon: 'Building2',
    items: [
      { name: 'Virtual Office Address', image: virtualOffice, description: 'A virtual business address at TRACE Expert City.' },
      { name: 'Promotions', image: promotions, description: 'Promotional opportunities at TRACE Expert City.' },
      { name: 'Bay 06', image: bay06, description: 'Shared desks for co-working at Expert City.' },
      { name: 'Bay 09', image: bay09, description: 'A co-working space for individuals and teams.' },
      { name: 'The Third Place Hot Seats', image: thirdPlaceSeating, description: 'Flexible desks at The Third Place.', href: '/spaces' },
    ],
  },
  {
    id: 'food-and-refreshments',
    title: 'Food Experience Hub',
    summary: 'Cafés, coffee shops and places to eat',
    accent: 'gold',
    icon: 'Utensils',
    items: [
      { name: 'Love Cafe', image: loveCafe, description: 'A café for food and refreshments at Expert City.' },
      { name: 'Ceylon Zest', image: ceylonZest, imageFit: 'contain', description: 'A food and refreshment outlet at Expert City.' },
      { name: 'The Third Place Coffee Shop', image: thirdPlace, description: 'A coffee shop at The Third Place.', href: '/spaces' },
    ],
  },
];
