from rest_framework import serializers


class AssistantQuestionSerializer(serializers.Serializer):
    question = serializers.CharField(
        min_length=3,
        max_length=2000,
        trim_whitespace=True,
    )
    project_id = serializers.IntegerField(
        required=False,
        min_value=1,
    )
    category_id = serializers.IntegerField(
        required=False,
        min_value=1,
    )
