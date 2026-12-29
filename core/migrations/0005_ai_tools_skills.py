"""Ajoute les outils IA utilisés au quotidien, à la suite de Claude Code (famille « IA »)."""

from django.db import migrations

AI_TOOLS = ['Claude Code', 'Codex', 'Google Antigravity']


def add_ai_tools(apps, schema_editor):
    Skill = apps.get_model('core', 'Skill')
    base = Skill.objects.filter(category='dev', name='Claude Code').values_list('order', flat=True).first()
    if base is None:
        base = (Skill.objects.filter(category='dev').order_by('-order').values_list('order', flat=True).first() or 0) + 1
    for offset, name in enumerate(AI_TOOLS):
        Skill.objects.update_or_create(
            name=name, category='dev', defaults={'detail': 'IA', 'order': base + offset},
        )


class Migration(migrations.Migration):
    dependencies = [('core', '0004_cv_skills_and_email')]
    operations = [migrations.RunPython(add_ai_tools, migrations.RunPython.noop)]
