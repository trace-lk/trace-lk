import acceleratorIcon from '../../../../TRACE_Complete_Branding/assets/pillars/pillar-accelerator.png';
import connectorIcon from '../../../../TRACE_Complete_Branding/assets/pillars/pillar-connector.png';
import designIcon from '../../../../TRACE_Complete_Branding/assets/pillars/pillar-design.png';
import educationIcon from '../../../../TRACE_Complete_Branding/assets/pillars/pillar-education.png';
import industryIcon from '../../../../TRACE_Complete_Branding/assets/pillars/pillar-industry.png';

const publicPolicyImage = '/about-us/public-policy-lobbying.jpeg';

export const PILLARS_DATA = {
  title: 'Six Pillars of Innovation',
  subtitle: 'Connecting talent, research, industry, and community',
  items: [
    {
      id: 'accelerators-incubators',
      title: 'Accelerators & Incubators',
      href: '/accelerator-incubator',
      description:
        'TRACE drives entrepreneurship across Sri Lanka through powerful accelerator and incubator programs—including the National Startup Accelerator, Good Life X, AGcelerator, and the BREAD Center—empowering startups with expert mentorship, R&D grants, and global exposure.',
      icon: acceleratorIcon,
      featured: false,
      showLearnMore: true,
      visualType: 'accelerators',
      image: '/about-us/accelerators-incubators.jpeg',
    },
    {
      id: 'education-talent',
      title: 'Education & Talent Management',
      description:
        "Bridging Sri Lanka's tech skills gap through cutting-edge training programs, practical workshops, certification courses, and STEAM curriculum support in local schools to build globally competitive talent.",
      icon: educationIcon,
      featured: false,
      showLearnMore: true,
      visualType: 'education',
      image: '/about-us/education-talent-management.jpeg',
    },
    {
      id: 'industry-transformation',
      title: 'Industry & Business Transformation',
      description:
        "Fueling Sri Lanka's technological transformation through strategic industry collaborations, applied R&D initiatives, and investments that help businesses scale and innovate.",
      icon: industryIcon,
      featured: false,
      showLearnMore: true,
      visualType: 'industry',
      image: '/about-us/industry-business-transformation.jpeg',
    },
    {
      id: 'design-creativity',
      title: 'Design & Creativity Center',
      description:
        'Fostering design-led innovation and creative problem-solving through Science, Technology, Engineering, Arts, and Mathematics (STEAM) labs and collaborative spaces.',
      icon: designIcon,
      featured: false,
      showLearnMore: false,
      visualType: 'design',
      image: '/about-us/design-creativity-center.jpeg',
    },
    {
      id: 'community-hub',
      title: 'Community Hub',
      description:
        "Opening doors and creating connections that matter—linking startups, industry leaders, partners, and TRACE ambassadors to build powerful synergies across Sri Lanka's growing tech ecosystem.",
      icon: connectorIcon,
      featured: false,
      showLearnMore: false,
      visualType: 'community',
      image: '/about-us/community-hub.jpeg',
    },
    {
      id: 'public-policy-lobbying',
      title: 'Public Policy Lobbying',
      description:
        'Serves as the collective advocacy voice for Sri Lanka’s tech and innovation ecosystem, bridging the gap between industry leaders, startups, and government policymakers. This pillar actively shapes legislation, promotes progressive trade and tax policies, and eliminates regulatory barriers to create an enabling environment for tech export growth, foreign direct investment, and national digital infrastructure development.',
      icon: publicPolicyImage,
      featured: false,
      showLearnMore: false,
      visualType: 'public-policy',
      image: publicPolicyImage,
    },
  ],
};
