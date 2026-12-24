from rest_framework import serializers


class ProcessNoteSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255)
    original_content = serializers.CharField(
        min_length=20,
        max_length=50000,
    )


class UploadDocumentSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255)
    file = serializers.FileField()
