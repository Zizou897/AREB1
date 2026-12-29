"""Supprime les témoignages fictifs signés « Client à renseigner »."""

from django.db import migrations


def remove_placeholders(apps, schema_editor):
    Testimonial = apps.get_model('testimonials', 'Testimonial')
    Testimonial.objects.filter(author_name='Client à renseigner').delete()


class Migration(migrations.Migration):
    dependencies = [('testimonials', '0002_seed_testimonials')]
    operations = [migrations.RunPython(remove_placeholders, migrations.RunPython.noop)]
