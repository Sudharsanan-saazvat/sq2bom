export interface NavItem {
  label: string;
  icon: string;
  route?: string;
  roles?: string[];       
  expanded?: boolean;
  children?: NavItem[];
}
