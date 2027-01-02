import { ApiProperty } from '@nestjs/swagger';

export class WebAppManifestIconDto {
  @ApiProperty()
  src!: string;

  @ApiProperty()
  sizes!: string;

  @ApiProperty()
  type!: string;

  @ApiProperty()
  purpose!: string;
}

/** https://www.w3.org/TR/appmanifest/ */
export class WebAppManifestDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  short_name!: string;

  @ApiProperty()
  start_url!: string;

  @ApiProperty()
  scope!: string;

  @ApiProperty()
  display!: string;

  @ApiProperty()
  background_color!: string;

  @ApiProperty()
  theme_color!: string;

  @ApiProperty({ type: [WebAppManifestIconDto] })
  icons!: WebAppManifestIconDto[];
}
