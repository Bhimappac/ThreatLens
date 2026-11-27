import re
from dataclasses import dataclass
from typing import Optional

@dataclass
class Rule:
    id: str
    name: str
    severity: str
    mitre_technique: str
    mitre_tactic: str
    description_template: str
    ground_truth: str      # 'TP' or 'FP'
    explanation: str       # shown when user gets it wrong

RULES = [
    Rule("BF-001", "Brute Force Attack", "HIGH", "T1110", "Credential Access",
         "Brute force detected: {count} failed logins for {user} from {ip}",
         "TP",
         "5+ consecutive failed logins from the same IP is a confirmed brute force attack."),
    Rule("BF-002", "Credential Stuffing", "HIGH", "T1110.004", "Credential Access",
         "Credential stuffing: multiple users failed from {ip}",
         "TP",
         "Multiple different usernames failing from one IP is a credential stuffing campaign."),
    Rule("BF-003", "Success After Failures", "CRITICAL", "T1078", "Initial Access",
         "Successful login after {count} failures: {user} from {ip}",
         "TP",
         "A successful login immediately after repeated failures strongly indicates a compromised account."),
    Rule("WEB-001", "SQL Injection Attempt", "CRITICAL", "T1190", "Initial Access",
         "SQL injection detected in request from {ip}: {payload}",
         "TP",
         "UNION SELECT and -- comment patterns are unambiguous SQL injection signatures."),
    Rule("WEB-002", "XSS Attempt", "HIGH", "T1059.007", "Execution",
         "XSS attempt detected from {ip}: {payload}",
         "TP",
         "<script> tags and javascript: URI patterns in requests are confirmed XSS attempts."),
    Rule("WEB-003", "Directory Traversal", "HIGH", "T1083", "Discovery",
         "Path traversal detected from {ip}: {path}",
         "TP",
         "../ sequences in URL paths are directory traversal attacks attempting to read system files."),
    Rule("WEB-004", "Scanner Detected", "MEDIUM", "T1595", "Reconnaissance",
         "Automated scanner detected from {ip} — {count} requests",
         "FP",
         "This request came from an internal IP (10.x.x.x) running an authorised vulnerability scan — this is a false positive."),
    Rule("CMD-001", "Shadow File Read", "CRITICAL", "T1003.008", "Credential Access",
         "Sensitive file access: {user} read /etc/shadow",
         "TP",
         "Reading /etc/shadow is a credential dumping technique. No legitimate process needs to read this file directly."),
    Rule("CMD-002", "Reverse Shell", "CRITICAL", "T1059", "Execution",
         "Reverse shell command by {user}: {cmd}",
         "TP",
         "bash -i >& /dev/tcp/ is a textbook reverse shell. This is a confirmed compromise."),
    Rule("CMD-003", "Persistence Mechanism", "HIGH", "T1053", "Persistence",
         "Scheduled task or cron manipulation by {user}",
         "TP",
         "Modifying crontab or systemd services is a persistence technique used to survive reboots."),
    Rule("ANO-001", "Impossible Travel", "CRITICAL", "T1078", "Initial Access",
         "Impossible travel: {user} logged in from {ip1} and {ip2} within 2 minutes",
         "TP",
         "Logging in from Australia and Europe within 2 minutes is physically impossible — account is compromised."),
    Rule("ANO-002", "Off-Hours Access", "MEDIUM", "T1078", "Initial Access",
         "Off-hours access at {time}: {user} from {ip}",
         "FP",
         "This access came from a known on-call engineer's VPN IP during an approved maintenance window — this is a false positive."),
    Rule("EXF-001", "Large Data Transfer", "HIGH", "T1041", "Exfiltration",
         "Large outbound transfer: {bytes} bytes to {ip}",
         "FP",
         "This transfer was to an authorised backup server (192.168.1.250) during the nightly backup window — this is a false positive."),
]

RULE_MAP = {r.id: r for r in RULES}

SQL_PATTERNS = [
    r"(?i)(union\s+select|select\s+\*|drop\s+table|insert\s+into|'--|\bor\b\s+1=1)",
    r"(?i)(;.*(drop|delete|update|insert))",
    r"(?i)(\bexec\b|\bxp_|\bsp_)",
]
XSS_PATTERNS = [
    r"(?i)(<script|javascript:|on\w+=|<img[^>]+src=)",
    r"(?i)(alert\(|eval\(|document\.cookie)",
]
TRAVERSAL_PATTERNS = [r"\.\./", r"\.\.\\", r"%2e%2e", r"%252e"]
SCANNER_UAS = ["nikto","nmap","sqlmap","masscan","dirbuster","gobuster","burpsuite","metasploit","acunetix"]
SHADOW_CMDS = ["cat /etc/shadow","cat /etc/passwd","/etc/shadow","unshadow"]
SHELL_PATTERNS = [r"bash -i.*>&",r"/dev/tcp/",r"nc -e",r"python.*socket",r"perl.*socket",r"rm /tmp/f.*mkfifo"]
PERSIST_PATTERNS = [r"crontab -e",r"/etc/cron",r"systemctl enable",r"\.bashrc",r"\.bash_profile",r"rc\.local"]


def _alert(rule: Rule, **kwargs) -> dict:
    return {
        "rule_id": rule.id,
        "rule_name": rule.name,
        "severity": rule.severity,
        "mitre_technique": rule.mitre_technique,
        "mitre_tactic": rule.mitre_tactic,
        "description": rule.description_template.format(**kwargs),
        "ground_truth": rule.ground_truth,
        "explanation": rule.explanation,
        **{k: v for k, v in kwargs.items() if k in ("source_ip", "user")},
    }


def check_sql_injection(line, ip=""):
    for p in SQL_PATTERNS:
        if re.search(p, line):
            return _alert(RULE_MAP["WEB-001"], ip=ip or "unknown",
                          payload=line[:80], source_ip=ip)
    return None

def check_xss(line, ip=""):
    for p in XSS_PATTERNS:
        if re.search(p, line):
            return _alert(RULE_MAP["WEB-002"], ip=ip or "unknown",
                          payload=line[:80], source_ip=ip)
    return None

def check_traversal(line, ip=""):
    for p in TRAVERSAL_PATTERNS:
        if re.search(p, line, re.IGNORECASE):
            return _alert(RULE_MAP["WEB-003"], ip=ip or "unknown",
                          path=line[:80], source_ip=ip)
    return None

def check_scanner(line, ip=""):
    lower = line.lower()
    for ua in SCANNER_UAS:
        if ua in lower:
            return _alert(RULE_MAP["WEB-004"], ip=ip or "unknown",
                          count="multiple", source_ip=ip)
    return None

def check_shadow(line, user=""):
    lower = line.lower()
    for cmd in SHADOW_CMDS:
        if cmd in lower:
            return _alert(RULE_MAP["CMD-001"], user=user or "unknown")
    return None

def check_reverse_shell(line, user=""):
    for p in SHELL_PATTERNS:
        if re.search(p, line, re.IGNORECASE):
            return _alert(RULE_MAP["CMD-002"], user=user or "unknown",
                          cmd=line[:80])
    return None

def check_persistence(line, user=""):
    for p in PERSIST_PATTERNS:
        if re.search(p, line, re.IGNORECASE):
            return _alert(RULE_MAP["CMD-003"], user=user or "unknown")
    return None

def analyze_line(line: str, source: str = "unknown") -> list:
    ip_m = re.search(r'\b(\d{1,3}\.){3}\d{1,3}\b', line)
    ip = ip_m.group(0) if ip_m else ""
    user_m = re.search(r'user[=:]?\s*(\w+)', line, re.IGNORECASE)
    user = user_m.group(1) if user_m else ""

    results = []
    for fn in [check_sql_injection, check_xss, check_traversal, check_scanner]:
        r = fn(line, ip)
        if r: results.append(r)
    for fn in [check_shadow, check_reverse_shell, check_persistence]:
        r = fn(line, user)
        if r: results.append(r)
    return results
