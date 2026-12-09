import React, { lazy } from "react";
import { SW } from "./wrappers";

const MainLayout = lazy(() => import("../layouts/MainLayout"));
const HomePage = lazy(() => import("../pages/HomePage"));
const ContactUs = lazy(() => import("../pages/ContactUs"));
const TeamPage = lazy(() => import("../pages/TeamPage"));
const CompanyRegistrationPage = lazy(() => import("../pages/CompanyRegistrationPage"));
const InternsPortal = lazy(() => import("../pages/InternsPortal"));

const publicRoutes = [
  {
    path: "/",
    element: <SW><MainLayout /></SW>,
    children: [
      { index: true, element: <SW><HomePage /></SW> },
      { path: "contact-us", element: <SW><ContactUs /></SW> },
      { path: "team", element: <SW><TeamPage /></SW> },
      { path: "register", element: <SW><CompanyRegistrationPage /></SW> },
      { path: "internships/apply", element: <SW><InternsPortal /></SW> },
    ],
  },
];

export default publicRoutes;
