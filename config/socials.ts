import { Icons } from "@/components/common/icons";

interface SocialInterface {
  name: string;
  username: string;
  icon: any;
  link: string;
}

export const SocialLinks: SocialInterface[] = [
  {
    name: "Github",
    username: "@mariamazhari",
    icon: Icons.gitHub,
    link: "https://github.com/mariamazhari",
  },
  {
    name: "LinkedIn",
    username: "mariam azhari",
    icon: Icons.linkedin,
    link: "https://www.linkedin.com/in/mariamazhari",
  },
  {
    name: "Twitter",
    username: "@mariamazhari",
    icon: Icons.twitter,
    link: "https://twitter.com/mariamazhari",
  },
  {
    name: "Gmail",
    username: "mariam.azhari",
    icon: Icons.gmail,
    link: "mailto:mariam.azhari@gmail.com",
  },
];
