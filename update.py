import sys
with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

old_theme_btn = '''\
            <button class="theme-btn" id="theme-toggle">
                <i class="fas fa-sun"></i>
            </button>'''

new_theme_btn = '''\
            <button class="theme-btn" id="theme-toggle">
                <i class="fas fa-moon"></i>
            </button>'''

content = content.replace(old_theme_btn, new_theme_btn)

old_about = '''\
                        Development Life Cycle (SDLC). My expertise lies in building high-performance web applications
                        using <strong>ASP.NET Core (3.1/6/7/8/9)</strong>, <strong>MVC</strong>, and <strong>Web
                            API</strong> with <strong>MS SQL Server</strong>.</p>'''

new_about = '''\
                        Development Life Cycle (SDLC). My expertise lies in building high-performance web applications
                        using <strong>ASP.NET Core (3.1/6/7/8/9/10)</strong>, <strong>MVC</strong>, and <strong>Web
                            API</strong> with <strong>MS SQL Server</strong>.</p>'''

content = content.replace(old_about, new_about)

old_frameworks = '''\
                        <span>.NET Core (3.1/6/7/8/9)</span>
                        <span>ASP.NET MVC</span>
                        <span>Web API</span>
                        <span>ASP.NET Web-forms</span>
                        <span>Entity Framework</span>
                        <span>SignalR</span>
                        <span>Identity Framework</span>'''

new_frameworks = '''\
                        <span>.NET Core (3.1/6/7/8/9/10)</span>
                        <span>ASP.NET MVC</span>
                        <span>Web API</span>
                        <span>ASP.NET Web-forms</span>
                        <span>Entity Framework</span>
                        <span>SignalR</span>
                        <span>Identity Framework</span>'''

content = content.replace(old_frameworks, new_frameworks)

old_tools = '''\
                        <span>Clean Architecture</span>
                        <span>Repository Pattern</span>
                        <span>Agile (Scrum)</span>
                        <span>JWT</span>
                        <span>Telerik AJAX Controls</span>
                        <span>Bootstrap</span>
                        <span>jQuery</span>
                        <span>SignalR</span>
                        <span>RabbitMQ</span>
                        <span>JWT</span>'''

new_tools = '''\
                        <span>Clean Architecture</span>
                        <span>Repository Pattern</span>
                        <span>Agile (Scrum)</span>
                        <span>JWT</span>
                        <span>Telerik AJAX Controls</span>
                        <span>Bootstrap</span>
                        <span>jQuery</span>
                        <span>SignalR</span>
                        <span>RabbitMQ</span>
                        <span>Bot Development</span>
                        <span>Threading</span>
                        <span>Self-hosted Apps</span>
                        <span>Security Auditing</span>'''

content = content.replace(old_tools, new_tools)

old_exp = '''\
                    <p style="margin-top: 10px;">
                        Designed and developed Hybrid-Single Page Application using C# 5.0, .NET Framework 4.5, ASP.NET
                        MVC 5, .NET Core 3.1 and .NET 6 | 7 | 8 and SQL.
                        <br><br>
                        <strong>Key Achievement:</strong> Successfully led the migration of a legacy system from
                        <strong>OWIN authentication to JWT Token-based authentication</strong> in .NET 8, improving
                        security and scalability for decoupled microservices.
                        <br><br>
                        Worked as freelancer in .Net Developer and Microsoft-dynamic AX Technical Consultant.
                    </p>'''

new_exp = '''\
                    <p style="margin-top: 10px;">
                        Designed and developed Hybrid-Single Page Application using C# 5.0, .NET Framework 4.5, ASP.NET
                        MVC 5, .NET Core 3.1 and .NET 6 | 7 | 8 | 10 and SQL.
                        <br><br>
                        <strong>Key Achievements:</strong> 
                        <ul class="info-list" style="margin-top: 10px; display: block;">
                            <li style="margin-bottom: 5px; color: var(--text-secondary);"><i class="fas fa-check-circle" style="width: 20px; height: 20px; font-size: 0.8rem; margin-right: 10px;"></i> Successfully led the migration of a legacy system from <strong>.NET Framework to .NET Core 8</strong>, improving security and scalability.</li>
                            <li style="margin-bottom: 5px; color: var(--text-secondary);"><i class="fas fa-check-circle" style="width: 20px; height: 20px; font-size: 0.8rem; margin-right: 10px;"></i> Developed and maintained <strong>Bot applications</strong> and <strong>Self-hosted applications</strong>.</li>
                            <li style="margin-bottom: 5px; color: var(--text-secondary);"><i class="fas fa-check-circle" style="width: 20px; height: 20px; font-size: 0.8rem; margin-right: 10px;"></i> Implemented advanced <strong>Threading</strong> techniques for performance optimization.</li>
                            <li style="margin-bottom: 5px; color: var(--text-secondary);"><i class="fas fa-check-circle" style="width: 20px; height: 20px; font-size: 0.8rem; margin-right: 10px;"></i> Conducted comprehensive <strong>Security audits in code</strong>.</li>
                            <li style="margin-bottom: 5px; color: var(--text-secondary);"><i class="fas fa-check-circle" style="width: 20px; height: 20px; font-size: 0.8rem; margin-right: 10px;"></i> Upgraded and utilized <strong>.NET 10</strong> for modern application development.</li>
                        </ul>
                        <br>
                        Worked as freelancer in .Net Developer and Microsoft-dynamic AX Technical Consultant.
                    </p>'''

content = content.replace(old_exp, new_exp)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')
