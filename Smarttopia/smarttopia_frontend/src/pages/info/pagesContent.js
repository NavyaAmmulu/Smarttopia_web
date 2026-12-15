import { COMPANY } from "../../config/company";

// Contact ki email unte email chupistundi, lekapote Contact page ki pampistundi
const reach = COMPANY.email
    ? `email us at ${COMPANY.email}`
    : "use our Contact page";

const CONTACT = { label: "Contact us", to: "/contact" };
const COURSES = { label: "Browse courses", to: "/courses" };

/*
  Prathi footer page content ikkade untundi.
  Text marchali ante ee file lo marchandi, page code marchakkarledu.

  Format:
    title, intro, updated (true unte "Last updated" chupistundi),
    sections: [{ heading, text, list }], ctas: [{ label, to }]
*/
export const PAGES = {
    "/certificates": {
        title: "Professional certificates",
        intro:
            "Finish a course on Smarttopia and earn a certificate you can share with employers.",
        sections: [
            {
                heading: "How you earn one",
                list: [
                    "Enroll in a course and complete every lesson.",
                    "Open My Certificates from your dashboard.",
                    "Select Get certificate, then download it as a PDF."
                ]
            },
            {
                heading: "Every certificate can be verified",
                text:
                    "Each certificate has a unique ID. Anyone can enter it on our verification page to confirm the learner, the course and the issue date."
            }
        ],
        ctas: [{ label: "Verify a certificate", to: "/verify" }, COURSES]
    },

    "/bootcamps": {
        title: "Bootcamps",
        intro: "Hands-on learning built around real projects.",
        sections: [
            {
                heading: "What to expect",
                list: [
                    "Project-based lessons you can add to your portfolio.",
                    "Guidance from experienced mentors.",
                    "A verifiable certificate when you finish."
                ]
            },
            {
                heading: "Find a program",
                text:
                    "Browse the course catalogue to see what is open for enrolment today. If you are looking for an upcoming bootcamp, tell us your goal and we will get back to you."
            }
        ],
        ctas: [COURSES, CONTACT]
    },

    "/universities": {
        title: "University partnerships",
        intro: "Bring practical, job-focused learning to your students.",
        sections: [
            {
                heading: "Ways we can work together",
                list: [
                    "Offer Smarttopia courses to your students alongside their curriculum.",
                    "Run workshops and short programs on your campus.",
                    "Track student progress and completions.",
                    "Give students certificates that employers can verify."
                ]
            },
            {
                heading: "How to start",
                text:
                    "Send us a short note about your institution and what you have in mind. Our team will reply to talk about the next steps."
            }
        ],
        ctas: [CONTACT]
    },

    "/corporate": {
        title: "Corporate training",
        intro: "Help your team build new skills at their own pace.",
        sections: [
            {
                heading: "What we can discuss with you",
                list: [
                    "Enrolling your team in selected courses.",
                    "Following the progress of your learners.",
                    "Certificates for completed courses.",
                    "Course topics suited to your team's work."
                ]
            },
            {
                heading: "Get in touch",
                text:
                    "Tell us about your team and the skills you want to build. We will reply with options that fit."
            }
        ],
        ctas: [CONTACT]
    },

    "/internships": {
        title: "Internships",
        intro: "Gain practical experience alongside your learning.",
        sections: [
            {
                heading: "Who it is for",
                text:
                    "Students and recent graduates who want to work on real projects with guidance from mentors."
            },
            {
                heading: "How to apply",
                text:
                    "Tell us about yourself and the area you are interested in. We will get back to you with the next steps."
            }
        ],
        ctas: [CONTACT]
    },

    "/teach": {
        title: "Become an instructor",
        intro: "Share what you know with learners on Smarttopia.",
        sections: [
            {
                heading: "What we look for",
                list: [
                    "Real-world experience in your subject.",
                    "Clear, friendly communication.",
                    "The ability to build practical lessons and assessments."
                ]
            },
            {
                heading: "How to apply",
                text:
                    "Tell us about your background and the course you would like to teach."
            }
        ],
        ctas: [CONTACT]
    },

    "/careers-guide": {
        title: "Career resources",
        intro: "Simple tips to help you move from learning to working.",
        sections: [
            {
                heading: "Your resume",
                list: [
                    "Keep it to one page and put your strongest projects first.",
                    "Describe what you built and what it achieved, not just the tools you used.",
                    "Tailor it to each role you apply for."
                ]
            },
            {
                heading: "Your portfolio",
                list: [
                    "Put two or three finished projects on GitHub.",
                    "Add a short README to each project that explains what it does and how to run it."
                ]
            },
            {
                heading: "Interview preparation",
                list: [
                    "Practise explaining your projects in simple words.",
                    "Revise the basics of the skills in your resume.",
                    "Do a mock interview with a friend or mentor."
                ]
            },
            {
                heading: "Your job search",
                list: [
                    "Apply to roles that match your skills.",
                    "Follow up politely after a week.",
                    "Keep learning while you search."
                ]
            }
        ],
        ctas: [COURSES]
    },

    "/jobs": {
        title: "Job listings",
        intro: "We are building a job board for Smarttopia learners.",
        sections: [
            {
                heading: "Coming soon",
                text:
                    "Job listings are not available yet. In the meantime, our career resources have resume and interview tips."
            }
        ],
        ctas: [{ label: "Career resources", to: "/careers-guide" }]
    },

    "/stories": {
        title: "Student stories",
        intro: "Stories from Smarttopia learners will appear here.",
        sections: [
            {
                heading: "Share yours",
                text:
                    "Finished a course with us? We would love to hear how it went and what you are doing now."
            }
        ],
        ctas: [CONTACT]
    },

    "/help": {
        title: "Help centre",
        intro: "Quick answers to common questions.",
        sections: [
            {
                heading: "How do I enroll in a course?",
                text:
                    "Log in, open the course page, and select Enroll Now for a free course or Pay & Enroll for a paid one."
            },
            {
                heading: "How do I pay for a course?",
                text:
                    "Payments are handled securely by Razorpay. Choose any of the payment options shown in the payment window."
            },
            {
                heading: "I paid, but I am not enrolled.",
                text: `Refresh the course page after a minute. If you still cannot see your lessons, ${reach} with your payment ID.`
            },
            {
                heading: "Where do I watch my lessons?",
                text:
                    "After you enroll, open the course and select Lessons. Lessons are available only to enrolled learners."
            },
            {
                heading: "How do I get my certificate?",
                text:
                    "Complete all the lessons in the course, open My Certificates from your dashboard, and select Get certificate."
            },
            {
                heading: "How can someone verify my certificate?",
                text:
                    "Share your certificate ID. They can enter it on the Verify a certificate page."
            },
            {
                heading: "How do I ask for a refund?",
                text: "Please read our refund policy for the steps."
            }
        ],
        ctas: [{ label: "Refund policy", to: "/refund-policy" }, CONTACT]
    },

    "/careers": {
        title: "Careers at Smarttopia",
        intro: "Want to help build the future of learning?",
        sections: [
            {
                heading: "Open roles",
                text:
                    "We do not have any openings listed right now. You can still send us your CV and a short note about the role you are interested in."
            }
        ],
        ctas: [CONTACT]
    },

    "/blog": {
        title: "Blog",
        intro: "Articles and updates from Smarttopia.",
        sections: [
            {
                heading: "Coming soon",
                text:
                    "We are preparing our first articles. Meanwhile, you can explore our courses."
            }
        ],
        ctas: [COURSES]
    },

    "/accessibility": {
        title: "Accessibility",
        intro: "We want everyone to be able to use Smarttopia.",
        sections: [
            {
                heading: "Our aim",
                text:
                    "We aim to make our website easy to use with a keyboard, readable on different screen sizes, and friendly to common assistive tools."
            },
            {
                heading: "If you face a problem",
                text: `If something on our website is hard to use, please ${reach} and tell us what happened. We will work to fix it.`
            }
        ],
        ctas: [CONTACT]
    },

    "/privacy": {
        title: "Privacy policy",
        updated: true,
        intro: `This policy explains what information ${COMPANY.shortName} collects and how we use it.`,
        sections: [
            {
                heading: "Information we collect",
                list: [
                    "Account details you give us, such as your name and email. Your password is stored in a hashed form, not as plain text.",
                    "Your learning activity, such as courses you enroll in, lessons you complete, quiz and assignment results, and certificates.",
                    "Payment records. Payments are processed by Razorpay. We receive the payment status, amount and a payment reference. We do not store your card or bank details."
                ]
            },
            {
                heading: "How we use it",
                list: [
                    "To create and manage your account.",
                    "To give you access to courses and track your progress.",
                    "To issue and verify certificates.",
                    "To process payments and prevent misuse.",
                    "To reply to your requests."
                ]
            },
            {
                heading: "Certificate verification",
                text:
                    "When someone enters a certificate ID on our verification page, they can see the learner's name, the course and the issue date."
            },
            {
                heading: "Cookies and local storage",
                text:
                    "We store a sign-in token in your browser so you stay logged in. It is removed when you log out."
            },
            {
                heading: "Sharing",
                text:
                    "We do not sell your personal information. We share it only with services that help us run Smarttopia, such as our payment provider, or when the law requires it."
            },
            {
                heading: "Your choices",
                text: `You can ask us to correct or delete your account information. Please ${reach}.`
            }
        ],
        ctas: [CONTACT]
    },

    "/terms": {
        title: "Terms of service",
        updated: true,
        intro: `By using ${COMPANY.shortName}, you agree to these terms.`,
        sections: [
            {
                heading: "Your account",
                list: [
                    "Give accurate information when you register.",
                    "Keep your password safe. You are responsible for activity on your account.",
                    "Do not share your account with others."
                ]
            },
            {
                heading: "Courses and content",
                text:
                    "Course videos, lessons and materials belong to Smarttopia or its instructors. You may use them for your own learning. You may not copy, record, share or resell them."
            },
            {
                heading: "Payments",
                text:
                    "Prices are shown in Indian rupees. Paid courses are processed through Razorpay, and you are enrolled after your payment is confirmed. Refunds are covered by our refund policy."
            },
            {
                heading: "Certificates",
                text:
                    "A certificate is issued after you complete all lessons in a course. We may revoke a certificate if it was obtained dishonestly."
            },
            {
                heading: "Acceptable use",
                list: [
                    "Do not try to break, overload or gain unauthorised access to the website.",
                    "Do not upload harmful or unlawful content.",
                    "Do not misuse quizzes, assignments or certificates."
                ]
            },
            {
                heading: "Suspension and changes",
                text:
                    "We may suspend accounts that break these terms. We may update these terms from time to time, and the date at the top shows the latest version."
            },
            {
                heading: "Governing law",
                text: "These terms are governed by the laws of India."
            }
        ],
        ctas: [CONTACT]
    },

    "/refund-policy": {
        title: "Refund policy",
        updated: true,
        intro: "We want you to be happy with your course.",
        sections: [
            {
                heading: "Refund window",
                text: `You can ask for a refund within ${COMPANY.refundDays} days of buying a paid course.`
            },
            {
                heading: "How to ask",
                text: `Please ${reach} with the email you registered with, the course name and your payment ID.`
            },
            {
                heading: "How you are paid back",
                text:
                    "Approved refunds go back to the original payment method. It may take several business days for the amount to show in your account."
            },
            {
                heading: "Free courses",
                text: "Free courses do not involve any payment, so no refund applies."
            }
        ],
        ctas: [CONTACT]
    }
};
