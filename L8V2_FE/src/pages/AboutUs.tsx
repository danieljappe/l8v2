import { motion } from 'framer-motion';
import { ArrowRight, Linkedin, Github, Instagram } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useInstagramPosts } from '../hooks/useApi';
import InstagramEmbed from '../components/InstagramEmbed';
import { INSTAGRAM_HANDLE, INSTAGRAM_PROFILE_URL } from '../config/social';
import { useSEO } from '../hooks/useSEO';
import { BOOKING_ENABLED } from '../config/features';

const AboutUs = () => {
  const { data: instagramPosts } = useInstagramPosts('about', 3);

  // SEO optimization
  useSEO({
    title: 'Om L8 Events - Vores Mission',
    description: 'Lær mere om L8 Events - vi kuraterer events med fokus på den nye bølge af dansk musik og fungerer som bindeled mellem nye talenter og etablerede spillesteder. Siden marts 2024 har vi vokset fra festlokale til Distortion scene.',
    keywords: 'L8 Events om os, team, mission, dansk musik, vækstlaget musik, event management, musikkopplevelser, elektronisk musik, event organisatorer, musik fællesskab, spillesteder, kunstnere booking',
    url: '/about'
  });

  const fadeIn = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: {
        duration: 0.4,
        ease: "easeOut"
      }
    }
  };

  const pageVariants = {
    initial: {
      opacity: 0,
      y: 20
    },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: "easeOut"
      }
    }
  };

  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={pageVariants}
      className="min-h-screen bg-gradient-to-b from-l8-dark to-l8-blue-dark text-white py-20 px-4 sm:px-6 lg:px-8"
    >
      {/* Hero Section */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={fadeIn}
        className="max-w-7xl mx-auto text-center mb-20 pt-12"
      >
        <motion.h1
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ 
            duration: 0.8,
            type: "spring",
            stiffness: 100
          }}
          className="text-5xl md:text-6xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-l8-beige to-l8-blue"
        >
          Om Os
        </motion.h1>
        <motion.p
          variants={fadeIn}
          transition={{ delay: 0.3 }}
          className="text-xl text-l8-beige max-w-3xl mx-auto"
        >
          L8 kuraterer events med fokus på den nye bølge af dansk musik. Vi arbejder for at løfte og showcase artister i vækstlaget – og fungerer som bindeled mellem de nye talenter og de etablerede spillesteder. Siden vores første event i marts 2024 er vi vokset fra et lille festlokale i Sydhavnen til en scene på Distortion - og alt der i mellem. <br></br> Udforsk vores <Link to="/events" className="text-l8-blue hover:text-l8-blue-light transition-colors underline">kommende events</Link>{BOOKING_ENABLED ? (<> eller <Link to="/booking" className="text-l8-blue hover:text-l8-blue-light transition-colors underline">book kunstnere</Link> til dit event.</>) : '.'}
        </motion.p>
      </motion.div>

      {/* Instagram Section */}
      <motion.section
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true, margin: "-100px" }}
        className="max-w-6xl mx-auto"
        aria-labelledby="about-instagram-heading"
      >
        <div className="flex flex-col items-center text-center mb-10">
          <h2 id="about-instagram-heading" className="text-3xl md:text-4xl font-bold mb-4">
            Følg med på Instagram
          </h2>
          <a
            href={INSTAGRAM_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-l8-dark transition hover:bg-white/85"
          >
            <Instagram className="h-5 w-5" />
            @{INSTAGRAM_HANDLE}
          </a>
        </div>
        {instagramPosts && instagramPosts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start" data-testid="about-instagram-posts">
            {instagramPosts.map(post => (
              <InstagramEmbed key={post.id} post={post} initialHeight={520} />
            ))}
          </div>
        )}
      </motion.section>

      {/* Contact CTA Section */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        viewport={{ once: true, margin: "-100px" }}
        className="max-w-4xl mx-auto mt-20 text-center"
      >
        <div className="bg-gradient-to-r from-l8-blue/10 to-l8-beige/10 backdrop-blur-sm rounded-2xl p-8 md:p-12 border border-white/10">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-3xl md:text-4xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-l8-beige to-l8-blue"
          >
            Ræk ud til os
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-l8-beige text-lg mb-8"
          >
            Vi brænder for at skabe og arbejde sammen med kulturskabere, ildsjæle, musikelskere, artister, brands og alt der imellem - alt i mens vi dygtiggører vores håndværk og forstørrer vores platform med et fokus på kvalitet, autenticitet og fællesskab som pejlemærket. <br/><br/> Har du et projekt, en release, et budskab eller noget helt fjerde som du tænker vi skal høre om? Så tøv ikke med et række ud!
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <Link
              to="/contact"
              className="inline-flex items-center px-8 py-4 rounded-xl bg-gradient-to-r from-l8-blue to-l8-blue-light text-white font-semibold text-lg hover:from-l8-blue-dark hover:to-l8-blue transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
            >
              Kontakt Os
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </motion.div>

      {/* Developer Credit Section */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        viewport={{ once: true, margin: "-100px" }}
        className="max-w-4xl mx-auto mt-20 text-center"
      >
        <div className="bg-gradient-to-r from-l8-blue/5 to-l8-beige/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex items-center justify-center mb-4"
          >
            <div className="w-12 h-12 bg-gradient-to-br from-l8-blue to-l8-blue-light rounded-full flex items-center justify-center mr-4">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-l8-beige to-l8-blue">
              Skabt med Kode
            </h3>
          </motion.div>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-l8-beige text-lg mb-6"
          >
            Denne hjemmeside blev designet og udviklet af Daniel Jappe Petersen i tæt samarbejde med L8 Events
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex flex-wrap items-center justify-center gap-4 text-sm text-l8-beige/80"
          >
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Node.js & Typescript</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <span>PostgreSQL</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-l8-blue rounded-full"></div>
              <span>React & TypeScript</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-cyan-500 rounded-full"></div>
              <span>Tailwind CSS</span>
            </div>
          </motion.div>
          
          {/* Developer Links */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="mt-6 pt-6 border-t border-white/10"
          >
            <p className="text-l8-beige/60 text-sm mb-4">
              Bygget med ❤️ for L8 Events fællesskabet
            </p>
            <div className="flex justify-center space-x-4">
              <motion.a
                href="https://www.linkedin.com/in/daniel-jappe-petersen-ab8649247/"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.1, y: -2 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 rounded-lg text-blue-300 hover:text-blue-200 transition-all duration-300"
              >
                <Linkedin className="w-4 h-4" />
                <span className="text-sm font-medium">LinkedIn</span>
              </motion.a>
              <motion.a
                href="https://github.com/danieljappe"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.1, y: -2 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-600/20 hover:bg-gray-600/30 border border-gray-500/30 rounded-lg text-gray-300 hover:text-gray-200 transition-all duration-300"
              >
                <Github className="w-4 h-4" />
                <span className="text-sm font-medium">GitHub</span>
              </motion.a>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default AboutUs; 