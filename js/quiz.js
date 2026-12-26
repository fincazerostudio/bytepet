/*
  quiz.js - THE GAME QUESTIONS
  ----------------------------
  To add your own, copy a line and change the words. The order is:
    [ question, right answer, wrong answer, why ]
  The toy's screen is small: keep a question under 38 letters and an answer
  under 16. The "why" can be as long as you like.
*/
const QUESTIONS = [
  ['How many bits in a byte?', '8', '4', 'A byte is 8 bits. Half a byte, 4 bits, is called a nibble.'],
  ['Which port is HTTPS?', '443', '80', 'HTTPS uses port 443. Port 80 is plain HTTP, with no encryption.'],
  ['Which port is SSH?', '22', '53', 'SSH, a secure remote command line, uses port 22. Port 53 is DNS.'],
  ['Which port is DNS?', '53', '25', 'DNS uses port 53. Port 25 is SMTP, for sending mail between servers.'],
  ['Which port is RDP?', '3389', '22', 'Windows Remote Desktop uses port 3389.'],
  ['What does DNS look up?', 'IP addresses', 'Passwords', 'DNS turns a name like example.com into an IP address.'],
  ['What hands out IP addresses?', 'DHCP', 'HTTP', 'A DHCP server gives each device an address when it joins the network.'],
  ['Which IP is your own PC?', '127.0.0.1', '8.8.8.8', '127.0.0.1 is called localhost or loopback: the computer talking to itself.'],
  ['Which is a private IP?', '192.168.1.5', '8.8.8.8', 'Addresses starting 192.168 are only used inside local networks.'],
  ['Show your IP on Windows?', 'ipconfig', 'ls', 'ipconfig shows network settings on Windows. On Linux, use ip addr.'],
  ['List files on Linux?', 'ls', 'cd', 'ls lists files. cd changes which folder you are in.'],
  ['Test if a host replies?', 'ping', 'mkdir', 'ping sends a small message and waits for an answer. mkdir makes a folder.'],
  ['Run one command as admin?', 'sudo', 'pwd', 'On Linux, sudo runs a command with administrator rights.'],
  ['Which loses data at power off?', 'RAM', 'SSD', 'RAM is short-term memory. An SSD keeps data without power.'],
  ['Fake email asks for password?', 'Phishing', 'Patching', 'Phishing tricks people into giving away secrets. Patching installs fixes.'],
  ['Which is MFA?', 'Password + code', 'Two passwords', 'MFA mixes different kinds of proof: something you know plus something you have.'],
  ['Can you undo a hash?', 'No', 'Yes', 'Hashing is one-way. Encryption can be reversed if you have the key.'],
  ['C in the CIA triad?', 'Confidentiality', 'Cybersecurity', 'The triad is confidentiality, integrity and availability.'],
  ['Which locks files for money?', 'Ransomware', 'Firewall', 'Ransomware encrypts files and demands payment. Good backups are the best defence.'],
  ['What filters network traffic?', 'Firewall', 'Monitor', 'A firewall allows or blocks traffic based on rules.'],
  ['First step in fixing a PC?', 'Find the problem', 'Reinstall', 'Ask questions and find the real problem before you change anything.'],
  ['Give users how much access?', 'Only what needed', 'Admin', 'This is least privilege: only the access a person needs for their job.'],
  ['What connects two networks?', 'Router', 'Keyboard', 'A router passes traffic between networks, such as your home and the internet.'],
  ['Which address is on the NIC?', 'MAC', 'URL', 'A MAC address is assigned to the network card itself.'],
];
if (typeof module !== 'undefined') module.exports = QUESTIONS;
